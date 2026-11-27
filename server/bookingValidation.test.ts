import { describe, expect, it } from "vitest";
import { TRPCError } from "@trpc/server";
import {
  assertBookingStatusTransition,
  validateBookingInput,
} from "./routers/expertisenow";

describe("validateBookingInput", () => {
  it("accepts a valid future booking duration", () => {
    const future = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    const result = validateBookingInput(future, 30);

    expect(result.durationMinutes).toBe(30);
    expect(result.startTime instanceof Date).toBe(true);
  });

  it("rejects invalid durations and times too close to now", () => {
    const tooSoon = new Date(Date.now() + 60 * 1000).toISOString();

    expect(() => validateBookingInput(tooSoon, 10)).toThrow(TRPCError);
    expect(() => validateBookingInput("not-a-date", 30)).toThrow(TRPCError);
  });

  it("accepts valid booking state transitions and rejects invalid ones", () => {
    expect(() => assertBookingStatusTransition("pending", "confirmed")).not.toThrow();
    expect(() => assertBookingStatusTransition("confirmed", "completed")).not.toThrow();
    expect(() => assertBookingStatusTransition("completed", "cancelled")).toThrow(TRPCError);
    expect(() => assertBookingStatusTransition("pending", "completed")).toThrow(TRPCError);
  });
});
