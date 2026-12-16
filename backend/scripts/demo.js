import { randomBytes } from "node:crypto";
// Explicit, local-only demo. MySQL remains the normal application database.
process.env.DB_DRIVER = "sqlite";
process.env.JWT_SECRET ||= randomBytes(48).toString("hex");
process.env.ADMIN_EMAIL ||= "admin@worklane.co";
process.env.ADMIN_NAME ||= "Alex Morgan";
process.env.ADMIN_PASSWORD ||= "WorklaneDemo!2026";
process.env.EMPLOYEE_PASSWORD ||= "WorklaneDemo!2026";
const { initDb } = await import("../src/db.js");
const { seed } = await import("./seed.js");
await initDb();
await seed();
const { app } = await import("../src/app.js");
app.listen(4000, "127.0.0.1", () =>
  console.log(
    "Local demo at http://localhost:4000. Demo accounts: admin@worklane.co or olivia@worklane.co; password: WorklaneDemo!2026",
  ),
);
