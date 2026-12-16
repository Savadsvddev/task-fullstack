import "dotenv/config";
import fs from "node:fs/promises";
import { readFileSync } from "node:fs";
export const sqlite = process.env.DB_DRIVER === "sqlite";
let connection;
let queue = Promise.resolve();
export async function initDb() {
  if (sqlite) {
    const { DatabaseSync } = await import("node:sqlite");
    connection = new DatabaseSync(process.env.SQLITE_PATH || "worklane.sqlite");
    connection.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;");
    const schema = await fs.readFile(
      new URL("../schema.sql", import.meta.url),
      "utf8",
    );
    const tables = schema
      .slice(schema.indexOf("CREATE TABLE"))
      .replaceAll(
        "INT PRIMARY KEY AUTO_INCREMENT",
        "INTEGER PRIMARY KEY AUTOINCREMENT",
      )
      .replaceAll(
        "TIMESTAMP DEFAULT CURRENT_TIMESTAMP",
        "TEXT DEFAULT CURRENT_TIMESTAMP",
      )
      .replaceAll(" DATE ", " TEXT ")
      .replace(/,\s*INDEX [^\n]+/g, "");
    connection.exec(tables);
  } else {
    const mysql = await import("mysql2/promise");
    connection = mysql.createPool({
      host: process.env.DB_HOST || "localhost",
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME || "worklane",
      ...(process.env.DB_SERVER_PUBLIC_KEY
        ? { serverPublicKey: readFileSync(process.env.DB_SERVER_PUBLIC_KEY) }
        : {}),
      waitForConnections: true,
      connectionLimit: 10,
      dateStrings: true,
    });
    await connection.query("SELECT 1");
  }
}
function execute(conn, sql, params = []) {
  if (!sqlite) return conn.execute(sql, params).then(([rows]) => rows);
  const stmt = conn.prepare(sql);
  if (/^\s*(SELECT|PRAGMA)/i.test(sql))
    return Promise.resolve(stmt.all(...params));
  const result = stmt.run(...params);
  return Promise.resolve({
    insertId: Number(result.lastInsertRowid),
    affectedRows: Number(result.changes),
  });
}
function serial(fn) {
  const result = queue.then(fn);
  queue = result.catch(() => {});
  return result;
}
export function query(sql, params = []) {
  return sqlite
    ? serial(() => execute(connection, sql, params))
    : execute(connection, sql, params);
}
export async function transaction(fn) {
  const run = async () => {
    const conn = sqlite ? connection : await connection.getConnection();
    try {
      if (sqlite) conn.exec("BEGIN");
      else await conn.beginTransaction();
      const result = await fn((sql, params) => execute(conn, sql, params));
      if (sqlite) conn.exec("COMMIT");
      else await conn.commit();
      return result;
    } catch (e) {
      if (sqlite) conn.exec("ROLLBACK");
      else await conn.rollback();
      throw e;
    } finally {
      if (!sqlite) conn.release();
    }
  };
  return sqlite ? serial(run) : run();
}
export async function closeDb() {
  if (sqlite) connection.close();
  else await connection.end();
}
