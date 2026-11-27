import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import mongoose from "mongoose";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerAuthRoutes } from "./authRoutes";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { connectDatabase } from "../mongodb";
import { ENV, validateEnv } from "./env";
import { createRateLimiter } from "./rateLimit";

function registerHealthRoutes(app: express.Express) {
  app.get("/health", (_req, res) => {
    res.json({
      status: "ok",
      environment: process.env.NODE_ENV ?? "development",
      uptimeSeconds: Number(process.uptime().toFixed(2)),
      timestamp: new Date().toISOString(),
    });
  });

  app.get("/ready", async (_req, res) => {
    try {
      await connectDatabase();
      const ready = mongoose.connection.readyState === 1;
      res.status(ready ? 200 : 503).json({
        status: ready ? "ready" : "not_ready",
        database: ready ? "connected" : "disconnected",
        environment: process.env.NODE_ENV ?? "development",
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      res.status(503).json({
        status: "not_ready",
        database: "error",
        environment: process.env.NODE_ENV ?? "development",
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      });
    }
  });
}

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  validateEnv();

  const app = express();
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  app.use((req, res, next) => {
    const startedAt = Date.now();

    res.on("finish", () => {
      const durationMs = Date.now() - startedAt;
      console.log(
        `[HTTP] ${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs}ms`
      );
    });

    next();
  });

  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error("[HTTP] Unhandled error:", error);
    res.status(500).json({
      message: "Internal server error",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  });

  registerHealthRoutes(app);

  app.use(
    "/api/auth",
    createRateLimiter({
      windowMs: 60 * 1000,
      max: 20,
      message: "Too many authentication requests. Please try again later.",
    })
  );

  app.use(
    "/api/trpc",
    createRateLimiter({
      windowMs: 60 * 1000,
      max: 120,
      message: "Too many API requests. Please slow down.",
    })
  );

  registerStorageProxy(app);
  registerAuthRoutes(app);

  // Database-backed routes should not start until MongoDB is available.
  await connectDatabase();
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = Number.parseInt(process.env.PORT || String(ENV.port), 10);
  const port = await findAvailablePort(preferredPort || ENV.port);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
