const isProduction = process.env.NODE_ENV === "production";
const parsedPort = Number.parseInt(process.env.PORT ?? "6000", 10);

const PLACEHOLDER_VALUES = [
  "replace-me",
  "replace-with",
  "your-agora",
  "your-manus",
  "example",
  "placeholder",
  "changeme",
  "change-me",
  "expertisenow-dev-secret-change-me",
  "development-local-secret",
  "******",
  "<your-",
  "<user>",
  "<password>",
  "<cluster>",
];

function hasPlaceholderValue(value: string | undefined): boolean {
  if (!value) {
    return true;
  }

  const normalized = value.trim().toLowerCase();
  return normalized.length === 0 || PLACEHOLDER_VALUES.some(token => normalized.includes(token));
}

export const ENV = {
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "development-local-secret",
  mongodbUri:
    process.env.MONGODB_URI ??
    (isProduction ? "" : "mongodb://localhost:27017/expertisenow"),
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction,
  port: Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 6000,
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "",
  stripeSecretKey: process.env.STRIPE_SECRET_KEY ?? "",
  stripePublishableKey: process.env.STRIPE_PUBLISHABLE_KEY ?? "",
  // Agora
  agoraAppId: process.env.AGORA_APP_ID ?? "",
  agoraAppCertificate: process.env.AGORA_APP_CERTIFICATE ?? "",
};

export function isAgoraConfigured(): boolean {
  return (
    !hasPlaceholderValue(ENV.agoraAppId) &&
    !hasPlaceholderValue(ENV.agoraAppCertificate)
  );
}

export function validateEnv(): void {
  const missing: string[] = [];
  const invalid: string[] = [];

  if (!ENV.mongodbUri || hasPlaceholderValue(ENV.mongodbUri)) {
    invalid.push("MONGODB_URI");
  } else {
    try {
      const mongoUri = new URL(ENV.mongodbUri);
      if (!["mongodb:", "mongodb+srv:"].includes(mongoUri.protocol) || !mongoUri.hostname) {
        invalid.push("MONGODB_URI");
      }
    } catch {
      invalid.push("MONGODB_URI");
    }
  }

  if (!Number.isInteger(ENV.port) || ENV.port < 1 || ENV.port > 65535) {
    invalid.push("PORT");
  }

  if (ENV.isProduction) {
    if (!process.env.JWT_SECRET || hasPlaceholderValue(process.env.JWT_SECRET) || process.env.JWT_SECRET.length < 32) {
      missing.push("JWT_SECRET");
    }

    if (!ENV.stripeSecretKey || hasPlaceholderValue(ENV.stripeSecretKey)) {
      missing.push("STRIPE_SECRET_KEY");
    }

    if (!ENV.stripePublishableKey || hasPlaceholderValue(ENV.stripePublishableKey)) {
      missing.push("STRIPE_PUBLISHABLE_KEY");
    }

    if (hasPlaceholderValue(ENV.agoraAppId)) {
      missing.push("AGORA_APP_ID");
    }

    if (hasPlaceholderValue(ENV.agoraAppCertificate)) {
      missing.push("AGORA_APP_CERTIFICATE");
    }
  }

  const issues = [...missing, ...invalid];
  if (issues.length > 0) {
    throw new Error(
      `Invalid environment configuration for ${ENV.isProduction ? "production" : "development"}: ${issues.join(", ")}`
    );
  }
}
