import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const root = fileURLToPath(new URL("../../", import.meta.url));
function listening(port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: "127.0.0.1", port });
    let settled = false;
    function finish(result) {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(result);
    }
    socket.setTimeout(1000);
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
    socket.once("timeout", () => finish(false));
  });
}
async function apiReady() {
  try {
    const response = await fetch("http://127.0.0.1:4000/api/health", {
      signal: AbortSignal.timeout(1200),
    });
    return response.ok && (await response.json()).status === "ok";
  } catch {
    return false;
  }
}
function openWindow(script) {
  const child = spawn(
    process.env.ComSpec || "cmd.exe",
    ["/k", "call", path.join(root, script)],
    { cwd: root, detached: true, stdio: "ignore", windowsHide: false },
  );
  child.on("error", (error) =>
    console.error(`Unable to open ${script}: ${error.message}`),
  );
  child.unref();
}
async function waitUntil(check, name) {
  const deadline = Date.now() + 25000;
  while (Date.now() < deadline) {
    if (await check()) return;
    await delay(300);
  }
  throw new Error(
    `${name} did not start. Check its Command Prompt window for the startup error.`,
  );
}
try {
  if (process.platform !== "win32")
    throw new Error(
      "This launcher is for Windows Command Prompt. Start the servers manually on other systems.",
    );
  if (!(await listening(3306))) {
    console.log("Starting MySQL in its own window…");
    openWindow("start-mysql.cmd");
    await waitUntil(() => listening(3306), "MySQL");
  } else console.log("MySQL is already running.");
  if (!(await apiReady())) {
    if (await listening(4000))
      throw new Error(
        "Port 4000 is occupied but the Worklane API is not healthy. Check the existing backend window before retrying.",
      );
    console.log("Starting the MySQL backend in its own window…");
    openWindow("start-backend.cmd");
    await waitUntil(apiReady, "Backend");
  } else console.log("Backend is already running.");
  if (!(await listening(5173))) {
    console.log("Starting the frontend in its own window…");
    openWindow("start-frontend.cmd");
    await waitUntil(() => listening(5173), "Frontend");
  } else console.log("Frontend is already running.");
  const health = await fetch("http://127.0.0.1:5173/api/health", {
    signal: AbortSignal.timeout(4000),
  });
  if (!health.ok || (await health.json()).status !== "ok")
    throw new Error(
      "The frontend cannot reach the backend. Check the frontend window for the proxy error.",
    );
  console.log(
    "\nWorklane is ready: http://127.0.0.1:5173/login\nKeep the MySQL, backend and frontend windows open while using the app.",
  );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
