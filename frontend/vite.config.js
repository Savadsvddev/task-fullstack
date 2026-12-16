import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    proxy: {
      "/api": {
        target: "http://127.0.0.1:4000",
        configure(proxy) {
          proxy.on("error", (_error, _request, response) => {
            if (
              response &&
              typeof response.writeHead === "function" &&
              !response.headersSent &&
              !response.writableEnded
            ) {
              response.writeHead(503, { "Content-Type": "application/json" });
              response.end(
                JSON.stringify({
                  message:
                    "The backend server is unavailable. Please start the server and try again.",
                }),
              );
            }
          });
        },
      },
    },
  },
});
