import type { Express, Request, Response } from "express";
import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { getSessionCookieOptions } from "./cookies";
import { auth } from "./auth";

export function registerAuthRoutes(app: Express) {
  // POST /api/auth/signup { name?, email, password }
  app.post("/api/auth/signup", async (req: Request, res: Response) => {
    try {
      const { email, password, name } = (req.body ?? {}) as {
        email?: string;
        password?: string;
        name?: string;
      };

      const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
      if (!normalizedEmail || !normalizedEmail.includes("@")) {
        res.status(400).json({ error: "Please provide a valid email address" });
        return;
      }

      if (typeof password !== "string" || password.trim().length < 8) {
        res.status(400).json({ error: "Password must be at least 8 characters" });
        return;
      }

      const user = await auth.signup({ email: normalizedEmail, password, name });
      const token = auth.createSessionToken(user);
      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: ONE_YEAR_MS });

      res.status(201).json({
        user: {
          id: user._id.toString(),
          email: user.email,
          name: user.name,
          role: user.role,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Signup failed";
      res.status(400).json({ error: message });
    }
  });

  // POST /api/auth/login { email, password }
  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const { email, password } = (req.body ?? {}) as {
        email?: string;
        password?: string;
      };

      const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
      if (!normalizedEmail || !normalizedEmail.includes("@")) {
        res.status(400).json({ error: "Please provide a valid email address" });
        return;
      }

      if (typeof password !== "string" || password.trim().length < 8) {
        res.status(400).json({ error: "Password must be at least 8 characters" });
        return;
      }

      const user = await auth.login({ email: normalizedEmail, password });
      const token = auth.createSessionToken(user);
      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: ONE_YEAR_MS });

      res.json({
        user: {
          id: user._id.toString(),
          email: user.email,
          name: user.name,
          role: user.role,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Login failed";
      res.status(401).json({ error: message });
    }
  });
}
