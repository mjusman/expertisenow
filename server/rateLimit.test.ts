import { describe, expect, it, vi } from "vitest";
import { createRateLimiter } from "./_core/rateLimit";

describe("createRateLimiter", () => {
  it("allows requests until the limit is reached", () => {
    const middleware = createRateLimiter({ windowMs: 60_000, max: 2 });
    const next = vi.fn();

    const req = { ip: "127.0.0.1", headers: {} } as any;
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as any;

    middleware(req, res, next);
    middleware(req, res, next);
    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(2);
    expect(res.status).toHaveBeenCalledWith(429);
  });
});
