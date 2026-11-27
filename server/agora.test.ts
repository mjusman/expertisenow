import { describe, expect, it } from "vitest";
import { createAgoraRtcToken } from "./_core/agora";

describe("createAgoraRtcToken", () => {
  it("creates a stable publisher UID and expiring token for a valid channel", () => {
    const first = createAgoraRtcToken({
      appId: "test-app-id",
      appCertificate: "test-app-certificate",
      channel: "expertisenow-room-abc123",
      userId: "507f1f77bcf86cd799439011",
      ttlSeconds: 600,
    });
    const second = createAgoraRtcToken({
      appId: "test-app-id",
      appCertificate: "test-app-certificate",
      channel: "expertisenow-room-abc123",
      userId: "507f1f77bcf86cd799439011",
      ttlSeconds: 600,
    });

    expect(first.uid).toBeGreaterThan(0);
    expect(first.uid).toBe(second.uid);
    expect(first.token).toBeTruthy();
    expect(first.expiresAt).toBeGreaterThan(Math.floor(Date.now() / 1000));
  });

  it("rejects missing credentials and invalid channel names", () => {
    expect(() =>
      createAgoraRtcToken({
        appId: "",
        appCertificate: "",
        channel: "valid-channel",
        userId: "client-id",
      }),
    ).toThrow(/credentials/);

    expect(() =>
      createAgoraRtcToken({
        appId: "test-app-id",
        appCertificate: "test-app-certificate",
        channel: "invalid/channel",
        userId: "client-id",
      }),
    ).toThrow(/channel name/);
  });
});
