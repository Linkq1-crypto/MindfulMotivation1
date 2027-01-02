import express from "express";
import { resolve } from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Storage } from "./storage.js";
import { createApi, apiError } from "./routes.js";

export function createApp(
  storage: Storage,
  secureCookies = process.env.NODE_ENV === "production" &&
    process.env.COOKIE_SECURE !== "0",
  staticRoot?: string,
) {
  const app = express();
  app.disable("x-powered-by");
  app.use((_req, res, next) => {
    res.set({
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
      "Content-Security-Policy":
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; worker-src 'self'",
    });
    next();
  });
  app.use(express.json({ limit: "32kb" }));
  app.use("/api", createApi(storage, secureCookies));
  if (staticRoot && existsSync(staticRoot)) {
    app.use(
      express.static(staticRoot, {
        index: false,
        setHeaders: (res, path) => {
          if (path.endsWith("sw.js") || path.endsWith("index.html"))
            res.setHeader("Cache-Control", "no-cache");
        },
      }),
    );
    app.get(/.*/, (_req, res) => {
      res
        .set("Cache-Control", "no-cache")
        .sendFile(resolve(staticRoot, "index.html"));
    });
  }
  app.use(apiError);
  return app;
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const database = new Storage(process.env.DB_PATH ?? ".data/motivame.sqlite");
  const app = createApp(
    database,
    process.env.COOKIE_SECURE !== "0" && !process.argv[1].endsWith(".ts"),
    resolve("dist/public"),
  );
  const port = Number(process.env.PORT ?? 5000);
  const server = app.listen(port, "0.0.0.0", () =>
    console.log("MotivaMe listening on port " + port),
  );
  const stop = () => {
    server.close(() => {
      database.close();
      process.exit(0);
    });
  };
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}
