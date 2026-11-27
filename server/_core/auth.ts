import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Request } from "express";
import { parse as parseCookieHeader } from "cookie";
import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { ForbiddenError } from "@shared/_core/errors";
import { ENV } from "./env";
import { connectDatabase } from "../mongodb";
import { User, type IUser } from "../models";

const BCRYPT_ROUNDS = 10;

export type SessionPayload = {
  openId: string;
  name: string;
};

export type AuthenticatedUser = IUser & {
  id: string;
  isCron?: boolean;
};

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validatePassword(password: string): string {
  const trimmed = password.trim();

  if (trimmed.length < 8) {
    throw ForbiddenError("Password must be at least 8 characters");
  }

  if (trimmed !== password) {
    throw ForbiddenError("Password cannot start or end with whitespace");
  }

  return trimmed;
}

// ---------------------------------------------------------------------------
// Password helpers
// ---------------------------------------------------------------------------
export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// ---------------------------------------------------------------------------
// Session token helpers
// ---------------------------------------------------------------------------
export function createSessionToken(
  user: Pick<IUser, "openId" | "name">,
  options: { expiresInMs?: number } = {}
): string {
  const secret = ENV.cookieSecret;
  const expiresInMs = options.expiresInMs ?? ONE_YEAR_MS;
  const payload: SessionPayload = {
    openId: user.openId,
    name: user.name ?? "",
  };
  return jwt.sign(payload, secret, {
    algorithm: "HS256",
    expiresIn: Math.floor(expiresInMs / 1000),
  });
}

export function verifySessionToken(
  token: string
): SessionPayload | null {
  try {
    const secret = ENV.cookieSecret;
    const decoded = jwt.verify(token, secret, { algorithms: ["HS256"] });
    const payload = decoded as jwt.JwtPayload & Partial<SessionPayload>;
    if (typeof payload.openId !== "string") return null;
    return {
      openId: payload.openId,
      name: payload.name ?? "",
    };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Signup / Login
// ---------------------------------------------------------------------------
export async function signup(input: {
  email: string;
  password: string;
  name?: string;
}): Promise<IUser> {
  await connectDatabase();
  const email = normalizeEmail(input.email);
  const password = validatePassword(input.password);

  if (!email || !email.includes("@")) {
    throw ForbiddenError("Please provide a valid email address");
  }

  const existing = await User.findOne({ email });
  if (existing) {
    throw ForbiddenError("An account with this email already exists");
  }
  const passwordHash = await hashPassword(password);
  const user = await User.create({
    openId: email,
    email,
    passwordHash,
    name: input.name?.trim() || null,
    loginMethod: "email",
    lastSignedIn: new Date(),
  });
  return user.toObject();
}

export async function login(input: {
  email: string;
  password: string;
}): Promise<IUser> {
  await connectDatabase();
  const email = normalizeEmail(input.email);
  const password = validatePassword(input.password);

  const user = await User.findOne({ email });
  if (!user || !user.passwordHash) {
    throw ForbiddenError("Invalid email or password");
  }
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    throw ForbiddenError("Invalid email or password");
  }
  user.lastSignedIn = new Date();
  await user.save();
  return user.toObject();
}

// ---------------------------------------------------------------------------
// Request authentication
// ---------------------------------------------------------------------------
export async function authenticateRequest(
  req: Request
): Promise<AuthenticatedUser | null> {
  await connectDatabase();

  // 1. Prefer session cookie.
  let sessionToken: string | undefined;
  const cookies = parseCookieHeader(req.headers.cookie ?? "");
  sessionToken = cookies[COOKIE_NAME];

  // 2. Fallback to Authorization header (Bearer token).
  if (!sessionToken) {
    const authHeader = req.headers.authorization;
    if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
      sessionToken = authHeader.slice(7);
    }
  }

  if (!sessionToken) return null;

  const session = verifySessionToken(sessionToken);
  if (!session) return null;

  const user = await User.findOne({ openId: session.openId });
  if (!user) return null;

  return {
    ...user.toObject(),
    id: user._id.toString(),
  } as AuthenticatedUser;
}

export const auth = {
  hashPassword,
  verifyPassword,
  createSessionToken,
  verifySessionToken,
  signup,
  login,
  authenticateRequest,
};
