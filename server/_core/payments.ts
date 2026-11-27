import Stripe from "stripe";

const normalizeCurrency = (value: string | undefined) => (value ?? "usd").toLowerCase();

function isMissingOrPlaceholder(value: string | undefined): boolean {
  if (!value) return true;
  const normalized = value.trim();
  if (!normalized) return true;
  return [
    "replace-me",
    "replace-with",
    "your-stripe",
    "your-secret",
    "change-me",
    "changeme",
    "example",
    "placeholder",
  ].some(token => normalized.toLowerCase().includes(token));
}

export function isStripeConfigured(): boolean {
  const key = process.env.STRIPE_SECRET_KEY;
  return Boolean(key && !isMissingOrPlaceholder(key));
}

function getStripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || !isStripeConfigured()) {
    throw new Error("Stripe is not configured");
  }
  return new Stripe(key);
}

export async function createPaymentIntent(input: {
  amount: number;
  currency?: string;
  description: string;
  metadata?: Record<string, string>;
}): Promise<{
  mode: "stripe" | "mock";
  paymentIntentId: string;
  clientSecret: string | null;
  amount: number;
  currency: string;
}> {
  const currency = normalizeCurrency(input.currency);
  const amountMajor = Math.max(0.01, Number(input.amount) || 0.01);
  const amountCents = Math.max(1, Math.round(amountMajor * 100));

  if (!isStripeConfigured()) {
    const mockId = `pi_mock_${Math.random().toString(36).slice(2, 12)}`;
    return {
      mode: "mock",
      paymentIntentId: mockId,
      clientSecret: null,
      amount: amountCents,
      currency,
    };
  }

  const stripe = getStripeClient();

  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountCents,
    currency,
    automatic_payment_methods: { enabled: true },
    description: input.description,
    metadata: input.metadata ?? {},
  });

  return {
    mode: "stripe",
    paymentIntentId: paymentIntent.id,
    clientSecret: paymentIntent.client_secret,
    amount: paymentIntent.amount,
    currency: paymentIntent.currency,
  };
}

export async function verifyPaymentIntent(input: {
  paymentIntentId: string;
  amount: number;
  currency?: string;
}): Promise<boolean> {
  if (!isStripeConfigured()) return false;

  const paymentIntent = await getStripeClient().paymentIntents.retrieve(
    input.paymentIntentId,
  );
  const expectedAmount = Math.round(input.amount * 100);

  return (
    paymentIntent.status === "succeeded" &&
    paymentIntent.amount_received === expectedAmount &&
    paymentIntent.currency === normalizeCurrency(input.currency)
  );
}
