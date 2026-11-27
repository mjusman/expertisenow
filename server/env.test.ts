import { afterEach, describe, expect, it, vi } from "vitest";

describe("validateEnv MongoDB configuration", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("accepts a MongoDB URI", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("MONGODB_URI", "mongodb://localhost:27017/expertisenow");
    const { validateEnv } = await import("./_core/env");

    expect(() => validateEnv()).not.toThrow();
  });

  it("rejects a non-MongoDB URI", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("MONGODB_URI", "https://localhost/expertisenow");
    const { validateEnv } = await import("./_core/env");

    expect(() => validateEnv()).toThrow(/MONGODB_URI/);
  });

  it("requires an explicit MongoDB URI in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("MONGODB_URI", "");
    const { validateEnv } = await import("./_core/env");

    expect(() => validateEnv()).toThrow(/MONGODB_URI/);
  });
});

describe("Agora configuration", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("does not accept example credentials as configured", async () => {
    vi.stubEnv("AGORA_APP_ID", "replace-with-your-agora-app-id");
    vi.stubEnv("AGORA_APP_CERTIFICATE", "replace-with-your-agora-app-certificate");
    const { isAgoraConfigured } = await import("./_core/env");

    expect(isAgoraConfigured()).toBe(false);
  });

  it("accepts configured Agora credentials", async () => {
    vi.stubEnv("AGORA_APP_ID", "agora-test-app-id");
    vi.stubEnv("AGORA_APP_CERTIFICATE", "agora-test-certificate");
    const { isAgoraConfigured } = await import("./_core/env");

    expect(isAgoraConfigured()).toBe(true);
  });
});
