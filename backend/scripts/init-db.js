import "dotenv/config";
import mysql from "mysql2/promise";
import { readFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
const name = process.env.DB_NAME || "worklane";
if (!/^[a-zA-Z0-9_]+$/.test(name))
  throw new Error(
    "DB_NAME may contain only letters, numbers, and underscores.",
  );
const connection = await mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD,
  ...(process.env.DB_SERVER_PUBLIC_KEY
    ? { serverPublicKey: readFileSync(process.env.DB_SERVER_PUBLIC_KEY) }
    : {}),
});
try {
  await connection.execute(
    `CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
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
    await connection.execute(statement);
  console.log(`MySQL database ${name} initialized. Run npm run seed next.`);
} finally {
  await connection.end();
}
