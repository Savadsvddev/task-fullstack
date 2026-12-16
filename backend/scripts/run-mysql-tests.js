import "dotenv/config";
import mysql from "mysql2/promise";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const name = "worklane_test_" + randomUUID().replaceAll("-", "");
if (!/^worklane_test_[a-f0-9]{32}$/.test(name))
  throw new Error("Invalid isolated test database name.");
const connection = await mysql.createConnection({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD,
  ...(process.env.DB_SERVER_PUBLIC_KEY
    ? { serverPublicKey: readFileSync(process.env.DB_SERVER_PUBLIC_KEY) }
    : {}),
  connectTimeout: 5000,
});
let created = false;
try {
  await connection.query(
    `CREATE DATABASE \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  created = true;
  await connection.query(`USE \`${name}\``);
  const schema = await readFile(
    new URL("../schema.sql", import.meta.url),
    "utf8",
  );
  for (const statement of schema
    .slice(schema.indexOf("CREATE TABLE"))
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean))
    await connection.query(statement);
  const [tables] = await connection.execute(
    "SELECT TABLE_NAME, ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA=?",
    [name],
  );
  assert.deepEqual(tables.map((table) => table.TABLE_NAME).sort(), [
    "employees",
    "task_comments",
    "tasks",
    "users",
  ]);
  assert.ok(tables.every((table) => table.ENGINE === "InnoDB"));
  const [[foreignKeys]] = await connection.execute(
    "SELECT COUNT(*) AS total FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=?",
    [name],
  );
  assert.equal(Number(foreignKeys.total), 4);
  const [[checks]] = await connection.execute(
    "SELECT COUNT(*) AS total FROM information_schema.TABLE_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=? AND CONSTRAINT_TYPE='CHECK'",
    [name],
  );
  assert.equal(Number(checks.total), 4);
  console.log(
    "Schema verified: 4 InnoDB tables, 4 foreign keys and 4 CHECK constraints.",
  );
  console.log(
    "Created an isolated MySQL test database. Application data will not be touched.",
  );
  const child = spawn(
    process.execPath,
    ["--test", "--test-concurrency=1", "test/api.test.js"],
    {
      cwd: fileURLToPath(new URL("../", import.meta.url)),
      stdio: "inherit",
      env: {
        ...process.env,
        TEST_DB_DRIVER: "mysql",
        DB_DRIVER: "mysql",
        DB_NAME: name,
      },
    },
  );
  process.exitCode = await new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", (code) => resolve(code ?? 1));
  });
} finally {
  if (created) {
    await connection.query(`DROP DATABASE \`${name}\``);
    console.log("Removed the isolated MySQL test database.");
  }
  await connection.end();
}
