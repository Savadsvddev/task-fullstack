import { initDb } from "./db.js";
import { app } from "./app.js";
await initDb();
const port = Number(process.env.PORT || 4000);
app.listen(port, "127.0.0.1", () =>
  console.log(`Worklane API: http://localhost:${port}`),
);
