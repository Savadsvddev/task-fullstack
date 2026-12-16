import "dotenv/config";
import fs from "node:fs/promises";
import { readFileSync } from "node:fs";
export const sqlite = process.env.DB_DRIVER === "sqlite";
const lockWaitTimeout = Number(process.env.DB_LOCK_WAIT_TIMEOUT || 3);
if (
  !Number.isInteger(lockWaitTimeout) ||
  lockWaitTimeout < 1 ||
  lockWaitTimeout > 30
)
  throw new Error(
    "DB_LOCK_WAIT_TIMEOUT must be an integer between 1 and 30 seconds.",
  );
let connection;
let queue = Promise.resolve();
export async function initDb() {
  if (sqlite) {
    const { DatabaseSync } = await import("node:sqlite");
    connection = new DatabaseSync(process.env.SQLITE_PATH || "worklane.sqlite");
    connection.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;");
    const schema = await fs.readFile(
      new URL("../schema.sqlite.sql", import.meta.url),
      "utf8",
    );
    connection.exec(schema);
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
      else {
        // Keep external SQL sessions from making writes hang for MySQL's default 50 seconds.
        await conn.query("SET SESSION innodb_lock_wait_timeout = ?", [
          lockWaitTimeout,
        ]);
        await conn.beginTransaction();
      }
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
