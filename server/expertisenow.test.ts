import { describe, expect, it } from "vitest";

describe("ExpertiseNow Commission and Booking Calculations", () => {
  it("calculates 15% platform commission and 85% expert earnings correctly", () => {
    const ratePerMinute = 5; // $5/min
    const durationMinutes = 20; // 20 mins
    const totalAmount = ratePerMinute * durationMinutes; // $100

    const platformCommission = Math.round(totalAmount * 0.15 * 100) / 100; // $15
    const expertEarnings = Math.round((totalAmount - platformCommission) * 100) / 100; // $85

    expect(totalAmount).toBe(100);
    expect(platformCommission).toBe(15);
    expect(expertEarnings).toBe(85);
  });

  it("handles 15-minute session calculation correctly", () => {
    const ratePerMinute = 4; // $4/min
    const durationMinutes = 15; // 15 mins
    const totalAmount = ratePerMinute * durationMinutes; // $60

    const platformCommission = Math.round(totalAmount * 0.15 * 100) / 100; // $9
    const expertEarnings = Math.round((totalAmount - platformCommission) * 100) / 100; // $51

    expect(totalAmount).toBe(60);
    expect(platformCommission).toBe(9);
    expect(expertEarnings).toBe(51);
  });
});
