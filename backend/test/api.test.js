import { test, after, before } from "node:test";
import assert from "node:assert/strict";
process.env.DB_DRIVER =
  process.env.TEST_DB_DRIVER === "mysql" ? "mysql" : "sqlite";
if (
  process.env.DB_DRIVER === "mysql" &&
  !/^worklane_test_[a-f0-9]{32}$/.test(process.env.DB_NAME || "")
)
  throw new Error(
    "Run npm run test:mysql to create an isolated database. Tests must not use the application database.",
  );
process.env.SQLITE_PATH = ":memory:";
process.env.JWT_SECRET = "test-only-random-secret-with-more-than-32-characters";
process.env.ADMIN_PASSWORD = "TestAdmin!2026";
process.env.ADMIN_EMAIL = "admin@worklane.co";
process.env.EMPLOYEE_PASSWORD = "TestEmployee!2026";
process.env.DB_LOCK_WAIT_TIMEOUT = "2";
const { initDb, closeDb, query } = await import("../src/db.js");
const { seed } = await import("../scripts/seed.js");
const { app } = await import("../src/app.js");
let server, base, admin, employee, other;
async function request(path, token, method = "GET", body) {
  const res = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  return {
    status: res.status,
    data: res.status === 204 ? null : await res.json(),
  };
}
async function login(email, password) {
  return (await request("/auth/login", null, "POST", { email, password })).data
    .token;
}
before(async () => {
  await initDb();
  await seed();
  server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}/api`;
  admin = await login("admin@worklane.co", "TestAdmin!2026");
  employee = await login("olivia@worklane.co", "TestEmployee!2026");
  other = await login("phoenix@worklane.co", "TestEmployee!2026");
});
after(async () => {
  if (server) await new Promise((r) => server.close(r));
  await closeDb();
});
test("anonymous and forged-token requests are rejected", async () => {
  assert.equal((await request("/tasks")).status, 401);
  assert.equal((await request("/employees", "made-up-token")).status, 401);
});
test("seeding an existing database skips safely without requiring new seed passwords", async () => {
  const [before] = await query("SELECT COUNT(*) AS count FROM users");
  const adminPassword = process.env.ADMIN_PASSWORD,
    employeePassword = process.env.EMPLOYEE_PASSWORD;
  delete process.env.ADMIN_PASSWORD;
  delete process.env.EMPLOYEE_PASSWORD;
  try {
    await seed();
  } finally {
    process.env.ADMIN_PASSWORD = adminPassword;
    process.env.EMPLOYEE_PASSWORD = employeePassword;
  }
  const [after] = await query("SELECT COUNT(*) AS count FROM users");
  assert.equal(after.count, before.count);
});
test("removed registration routes cannot create accounts", async () => {
  const [before] = await query("SELECT COUNT(*) AS count FROM users");
  assert.equal(
    (
      await request("/auth/signup", admin, "POST", {
        name: "Unexpected Admin",
        email: "unexpected@example.com",
        password: "UnusedPassword!2026",
        confirm_password: "UnusedPassword!2026",
      })
    ).status,
    404,
  );
  assert.equal((await request("/auth/setup", admin)).status, 404);
  const [after] = await query("SELECT COUNT(*) AS count FROM users");
  assert.equal(after.count, before.count);
});
test("role comes from the database and hashes never leave the API", async () => {
  const me = await request("/auth/me", employee);
  assert.equal(me.data.type, "employee");
  assert.equal(me.data.password_hash, undefined);
  assert.equal((await request("/employees", employee)).status, 403);
  assert.equal((await request("/dashboard", employee)).status, 403);
});
test("bad credentials and inactive logins are rejected", async () => {
  assert.equal(
    (
      await request("/auth/login", null, "POST", {
        email: "admin@worklane.co",
        password: "bad-password",
      })
    ).status,
    401,
  );
  assert.equal(
    (
      await request("/auth/login", null, "POST", {
        email: "sophia@worklane.co",
        password: "TestEmployee!2026",
      })
    ).status,
    401,
  );
});
test("employees see only their own tasks with server pagination", async () => {
  const me = (await request("/auth/me", employee)).data;
  const tasks = (await request("/tasks?limit=2&page=1", employee)).data;
  assert.equal(tasks.items.length, 2);
  assert.ok(tasks.total > 2);
  assert.ok(tasks.items.every((t) => t.employee_id === me.employee_id));
  assert.equal((await request("/tasks/1", other)).status, 404);
});
test("employees cannot read, comment on, or update another person’s task", async () => {
  assert.equal((await request("/tasks/2", employee)).status, 404);
  assert.equal(
    (
      await request("/tasks/2/status", employee, "PATCH", {
        status: "Completed",
        type: "admin",
        user_id: 1,
      })
    ).status,
    404,
  );
  assert.equal(
    (
      await request("/tasks/2/comments", employee, "POST", {
        comment: "unauthorized",
      })
    ).status,
    404,
  );
});
test("employees cannot create, reassign, delete tasks or create employees", async () => {
  assert.equal(
    (await request("/tasks", employee, "POST", { type: "admin" })).status,
    403,
  );
  assert.equal(
    (await request("/tasks/1", employee, "PUT", { employee_id: 2 })).status,
    403,
  );
  assert.equal((await request("/tasks/1", employee, "DELETE")).status, 403);
  assert.equal((await request("/employees", employee, "POST", {})).status, 403);
});
test("employee status changes and comments persist", async () => {
  assert.equal(
    (
      await request("/tasks/1/status", employee, "PATCH", {
        status: "Completed",
      })
    ).status,
    200,
  );
  const c = await request("/tasks/1/comments", employee, "POST", {
    comment: "Ready for review <script>test</script>",
  });
  assert.equal(c.status, 201);
  const t = (await request("/tasks/1", employee)).data;
  assert.equal(t.status, "Completed");
  assert.equal(t.comments.at(-1).author, "Olivia Rhye");
  assert.equal(
    t.comments.at(-1).comment,
    "Ready for review <script>test</script>",
  );
});
test("admin employee create/update/deactivate and duplicate email validation", async () => {
  const body = {
    name: "Test Person",
    email: "test@example.com",
    department: "Design",
    phone: "123",
    status: "Active",
    password: "TestAccount!2026",
    type: "admin",
  };
  const created = await request("/employees", admin, "POST", body);
  assert.equal(created.status, 201);
  const id = created.data.id;
  assert.equal((await request("/employees", admin, "POST", body)).status, 409);
  const token = await login(body.email, body.password);
  assert.equal((await request("/auth/me", token)).data.type, "employee");
  assert.equal(
    (
      await request(`/employees/${id}`, admin, "PUT", {
        ...body,
        name: "Updated Person",
      })
    ).status,
    200,
  );
  assert.equal(
    (await request(`/employees/${id}`, admin, "DELETE")).status,
    204,
  );
  assert.equal((await request("/auth/me", token)).status, 401);
});
test("inactive employees cannot receive new assignments", async () => {
  const body = {
    title: "Inactive assignment",
    description: "Test",
    employee_id: 11,
    priority: "High",
    status: "Pending",
    due_date: "2027-01-20",
  };
  assert.equal((await request("/tasks", admin, "POST", body)).status, 400);
});
test("status-only employee activation is admin-only and preserves password and profile", async () => {
  const [original] = await query(
    "SELECT u.password_hash,u.email,e.department FROM employees e JOIN users u ON u.id=e.user_id WHERE e.id=12",
  );
  assert.equal(
    (
      await request("/employees/12/status", employee, "PATCH", {
        status: "Active",
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await request("/employees/12/status", admin, "PATCH", {
        status: "invalid",
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await request("/employees/999999/status", admin, "PATCH", {
        status: "Active",
      })
    ).status,
    404,
  );
  const activated = await request("/employees/12/status", admin, "PATCH", {
    status: "Active",
    password: "ignored",
    email: "ignored@example.com",
  });
  assert.equal(activated.status, 200);
  assert.equal(activated.data.status, "Active");
  assert.equal(activated.data.email, original.email);
  assert.equal(activated.data.password_hash, undefined);
  assert.equal(
    (
      await request("/employees/12/status", admin, "PATCH", {
        status: "Active",
      })
    ).status,
    200,
  );
  const [stored] = await query(
    "SELECT u.password_hash,u.email,e.department FROM employees e JOIN users u ON u.id=e.user_id WHERE e.id=12",
  );
  assert.deepEqual(stored, original);
  const token = await login(original.email, "TestEmployee!2026");
  assert.ok(token);
  assert.equal((await request("/auth/me", token)).status, 200);
  assert.equal(
    (
      await request("/employees/12/status", admin, "PATCH", {
        status: "Inactive",
      })
    ).status,
    200,
  );
  assert.equal((await request("/auth/me", token)).status, 401);
});
test("task CRUD, date validation, filtering and deletion cascade", async () => {
  const body = {
    title: "Test unique task",
    description: "A scoped task",
    employee_id: 1,
    priority: "High",
    status: "Pending",
    due_date: "2027-01-20",
  };
  assert.equal(
    (
      await request("/tasks", admin, "POST", {
        ...body,
        due_date: "2027-02-31",
      })
    ).status,
    400,
  );
  const created = await request("/tasks", admin, "POST", body);
  assert.equal(created.status, 201);
  const id = created.data.id;
  assert.equal(
    (
      await request(`/tasks/${id}`, admin, "PUT", {
        ...body,
        title: "Updated unique task",
      })
    ).status,
    200,
  );
  await request(`/tasks/${id}/comments`, employee, "POST", {
    comment: "Testing cascade",
  });
  const filtered = (
    await request(
      "/tasks?search=unique&status=Pending&priority=High&sort=due",
      admin,
    )
  ).data;
  assert.equal(filtered.total, 1);
  assert.equal((await request(`/tasks/${id}`, admin, "DELETE")).status, 204);
  assert.equal((await request(`/tasks/${id}`, admin)).status, 404);
  assert.equal(
    (
      await query(
        "SELECT COUNT(*) AS count FROM task_comments WHERE task_id=?",
        [id],
      )
    )[0].count,
    0,
  );
});
test(
  "task creation returns a prompt conflict under a real MySQL lock and succeeds after release",
  { skip: process.env.DB_DRIVER !== "mysql", timeout: 15000 },
  async () => {
    const mysql = await import("mysql2/promise");
    const { readFileSync } = await import("node:fs");
    const locker = await mysql.createConnection({
      host: process.env.DB_HOST || "127.0.0.1",
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      ...(process.env.DB_SERVER_PUBLIC_KEY
        ? { serverPublicKey: readFileSync(process.env.DB_SERVER_PUBLIC_KEY) }
        : {}),
    });
    const body = {
      title: "Lock regression task",
      description: "Isolated test",
      employee_id: 1,
      priority: "Medium",
      status: "Pending",
      due_date: "2027-02-01",
    };
    const [before] = await query("SELECT COUNT(*) AS count FROM tasks");
    try {
      await locker.beginTransaction();
      await locker.execute(
        "SELECT id FROM employees WHERE id=? FOR UPDATE",
        [1],
      );
      const started = performance.now();
      const blocked = await request("/tasks", admin, "POST", body);
      assert.equal(blocked.status, 409);
      assert.match(blocked.data.message, /transaction/i);
      assert.ok(
        performance.now() - started < 8000,
        "The request should not wait for the default 50-second lock timeout.",
      );
      const [after] = await query("SELECT COUNT(*) AS count FROM tasks");
      assert.equal(after.count, before.count);
    } finally {
      await locker.rollback();
      await locker.end();
    }
    const retry = await request("/tasks", admin, "POST", body);
    assert.equal(retry.status, 201);
    assert.equal(
      (await request(`/tasks/${retry.data.id}`, admin, "DELETE")).status,
      204,
    );
  },
);
test("invalid inputs and SQL injection stay contained", async () => {
  assert.equal((await request("/tasks?page=-1", admin)).status, 400);
  assert.equal((await request("/tasks?sort=malicious", admin)).status, 400);
  assert.equal(
    (await request("/tasks/1/status", employee, "PATCH", { status: "invalid" }))
      .status,
    400,
  );
  assert.equal(
    (await request("/tasks?search=%27%20OR%201%3D1%20--", admin)).data.total,
    0,
  );
  assert.equal(
    (await request("/tasks/1/comments", employee, "POST", { comment: " " }))
      .status,
    400,
  );
});
test("dashboard counts reflect actual task records", async () => {
  const d = (await request("/dashboard", admin)).data;
  const tasks = (await request("/tasks", admin)).data;
  assert.equal(
    d.summary.reduce((n, s) => n + Number(s.count), 0),
    tasks.total,
  );
  assert.equal(Number(d.employees.total), 13);
});
