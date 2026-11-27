import { describe, expect, it, beforeEach } from "vitest";
import { createPaymentIntent } from "./_core/payments";

describe("createPaymentIntent", () => {
  beforeEach(() => {
    delete process.env.STRIPE_SECRET_KEY;
  });

  it("falls back to mock mode without Stripe config", async () => {
    const result = await createPaymentIntent({
      amount: 42.5,
      currency: "usd",
      description: "Test payment",
    });

    expect(result.mode).toBe("mock");
    expect(result.clientSecret).toBeNull();
    expect(result.amount).toBe(4250);
    expect(result.currency).toBe("usd");
    expect(result.paymentIntentId).toMatch(/^pi_mock_/);
  });
});
