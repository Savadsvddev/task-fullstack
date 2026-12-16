import "dotenv/config";
import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
// Open the existing persistent local database. Demo data is preserved.
process.env.DB_DRIVER = "sqlite";
process.env.SQLITE_PATH = "worklane.local.sqlite";
const secretFile = new URL("../.local-secret", import.meta.url);
if (!process.env.JWT_SECRET) {
  try {
    process.env.JWT_SECRET = (await readFile(secretFile, "utf8")).trim();
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
    const secret = randomBytes(48).toString("hex");
    try {
      await writeFile(secretFile, secret, { flag: "wx" });
      process.env.JWT_SECRET = secret;
    } catch (err) {
      if (err.code !== "EEXIST") throw err;
      process.env.JWT_SECRET = (await readFile(secretFile, "utf8")).trim();
    }
  }
}
const { initDb } = await import("../src/db.js");
await initDb();
const { app } = await import("../src/app.js");
app.listen(4000, "127.0.0.1", () =>
  console.log(
    "Worklane local API: http://localhost:4000. Sign in with your existing local account. Accounts are saved in worklane.local.sqlite. For the seeded preview, use npm run demo instead.",
  ),
);
