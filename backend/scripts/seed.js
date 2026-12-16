import "dotenv/config";
import bcrypt from "bcryptjs";
import { pathToFileURL } from "node:url";
import { initDb, query, transaction, closeDb } from "../src/db.js";
export async function seed() {
  const [{ count }] = await query("SELECT COUNT(*) AS count FROM users");
  if (Number(count)) {
    console.log(
      "Database already contains users. Seed skipped; existing data is preserved.",
    );
    return;
  }
  const password = process.env.ADMIN_PASSWORD,
    employeePassword = process.env.EMPLOYEE_PASSWORD;
  if (
    !password ||
    password.length < 10 ||
    !employeePassword ||
    employeePassword.length < 10
  )
    throw new Error(
      "Set ADMIN_PASSWORD and EMPLOYEE_PASSWORD (at least 10 characters) before seeding.",
    );
  const [adminHash, employeeHash] = await Promise.all([
    bcrypt.hash(password, 12),
    bcrypt.hash(employeePassword, 12),
  ]);
  const people = [
    ["Olivia Rhye", "olivia", "Design"],
    ["Phoenix Baker", "phoenix", "Engineering"],
    ["Lana Steiner", "lana", "Marketing"],
    ["Demi Wilkinson", "demi", "Design"],
    ["Drew Cano", "drew", "Engineering"],
    ["Natali Craig", "natali", "Operations"],
    ["Andi Lane", "andi", "Marketing"],
    ["Kate Morrison", "kate", "Design"],
    ["Anika Shah", "anika", "Engineering"],
    ["Marcus Chen", "marcus", "Operations"],
    ["Sophia Patel", "sophia", "Marketing"],
    ["Noah Williams", "noah", "Engineering"],
  ];
  const titles = [
    "Redesign the landing page",
    "Develop authentication API",
    "Q4 marketing campaign",
    "Update design system",
    "Fix dashboard responsiveness",
    "Prepare onboarding documents",
    "Review website accessibility",
    "Build notification service",
    "Create social media assets",
    "Optimize database queries",
    "Write product release notes",
    "Design mobile navigation",
    "Set up analytics tracking",
    "Customer feedback analysis",
    "Implement search filters",
    "Plan team workshop",
    "Test payment integration",
    "Update brand guidelines",
    "Create component library",
    "Launch email newsletter",
    "Review API documentation",
    "Organize project files",
    "Research user journeys",
    "Improve loading performance",
    "Complete security audit",
    "Publish help center articles",
    "Design welcome emails",
    "Clean up inactive accounts",
    "Build employee directory",
    "Review content calendar",
    "Set up staging environment",
    "Create quarterly report",
    "Update navigation icons",
    "Test cross-browser support",
    "Prepare sprint retrospective",
    "Archive completed projects",
  ];
  await transaction(async (q) => {
    await q(
      "INSERT INTO users(name,email,password_hash,type,status) VALUES(?,?,?,'admin','Active')",
      [
        process.env.ADMIN_NAME || "Alex Morgan",
        process.env.ADMIN_EMAIL || "admin@worklane.co",
        adminHash,
      ],
    );
    const ids = [],
      users = [];
    for (const [index, [name, address, department]] of people.entries()) {
      const user = await q(
        "INSERT INTO users(name,email,password_hash,type,status) VALUES(?,?,?,'employee',?)",
        [
          name,
          `${address}@worklane.co`,
          employeeHash,
          index > 9 ? "Inactive" : "Active",
        ],
      );
      const employee = await q(
        "INSERT INTO employees(user_id,phone,department) VALUES(?,?,?)",
        [user.insertId, `+1 (415) 555-${1201 + index}`, department],
      );
      ids.push(employee.insertId);
      users.push(user.insertId);
    }
    for (const [index, title] of titles.entries()) {
      const date = new Date();
      date.setDate(date.getDate() + (index % 14) - 4);
      const status =
        index < 6
          ? [
              "In Progress",
              "In Progress",
              "Pending",
              "Completed",
              "In Progress",
              "Pending",
            ][index]
          : index < 23
            ? "Completed"
            : index < 32
              ? "In Progress"
              : "Pending";
      const task = await q(
        "INSERT INTO tasks(title,description,employee_id,priority,status,due_date) VALUES(?,?,?,?,?,?)",
        [
          title,
          `Coordinate with the team to ${title.toLowerCase()}. Share progress updates and ensure the final work is ready for review.`,
          ids[index % 10],
          ["High", "High", "Medium", "Low", "High", "Medium"][index % 6],
          status,
          date.toISOString().slice(0, 10),
        ],
      );
      if (index === 1)
        await q(
          "INSERT INTO task_comments(task_id,user_id,comment) VALUES(?,?,?)",
          [
            task.insertId,
            users[1],
            "The API structure is ready. Working on validation next.",
          ],
        );
    }
  });
  console.log(
    "Seeded administrator, 12 employees and 36 tasks. Passwords came from environment variables.",
  );
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await initDb();
  await seed();
  await closeDb();
}
