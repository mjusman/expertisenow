import type { NextFunction, Request, Response } from "express";

const requestBuckets = new Map<string, { count: number; resetAt: number }>();

export type RateLimitOptions = {
  windowMs: number;
  max: number;
  message?: string;
  keyGenerator?: (req: Request) => string;
};

function getClientKey(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") {
    return forwarded.split(",")[0]?.trim() || req.ip || "unknown";
  }

  if (Array.isArray(forwarded)) {
    return forwarded[0]?.trim() || req.ip || "unknown";
  }

  return req.ip || "unknown";
}

export function createRateLimiter({
  windowMs,
  max,
  message = "Too many requests, please try again later.",
  keyGenerator = getClientKey,
}: RateLimitOptions) {
  return (req: Request, res: Response, next: NextFunction) => {
    const clientKey = keyGenerator(req);
    const now = Date.now();
    const bucket = requestBuckets.get(clientKey);

    if (!bucket || bucket.resetAt <= now) {
      requestBuckets.set(clientKey, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (bucket.count >= max) {
      return res.status(429).json({ error: message });
    }

    bucket.count += 1;
    return next();
  };
}
