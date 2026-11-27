import { createHash } from "node:crypto";
import { RtcRole, RtcTokenBuilder } from "agora-access-token";

export function createAgoraRtcToken(input: {
  appId: string;
  appCertificate: string;
  channel: string;
  userId: string;
  ttlSeconds?: number;
}) {
  if (!input.appId || !input.appCertificate) {
    throw new Error("Agora credentials are not configured");
  }

  if (!/^[a-zA-Z0-9 !#$%&'()*+,\-.:;<=>?@[\\\]^_`{|}~]{1,64}$/.test(input.channel)) {
    throw new Error("Invalid Agora channel name");
  }

  const digest = createHash("sha256").update(input.userId).digest();
  const uid = (digest.readUInt32BE(0) % 4_294_967_295) + 1;
  const expiresAt = Math.floor(Date.now() / 1000) + (input.ttlSeconds ?? 60 * 60);
  const token = RtcTokenBuilder.buildTokenWithUid(
    input.appId,
    input.appCertificate,
    input.channel,
    uid,
    RtcRole.PUBLISHER,
    expiresAt,
  );

  return { token, uid, expiresAt };
}
