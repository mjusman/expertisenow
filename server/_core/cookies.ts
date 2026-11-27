import type { CookieOptions, Request } from "express";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

function isSecureRequest(req: Request) {
  if (req.protocol === "https") return true;

  const forwardedProto = req.headers["x-forwarded-proto"];
  if (!forwardedProto) return false;

  const protoList = Array.isArray(forwardedProto)
    ? forwardedProto
    : forwardedProto.split(",");

  return protoList.some(proto => proto.trim().toLowerCase() === "https");
}

function isLocalHost(req: Request) {
  const host = req.headers.host ?? "";
  const hostname = host.split(":")[0]?.toLowerCase() ?? "";

  return LOCAL_HOSTS.has(hostname) || hostname.startsWith("localhost.");
}

export function getSessionCookieOptions(
  req: Request
): Pick<CookieOptions, "domain" | "httpOnly" | "path" | "sameSite" | "secure"> {
  const secure = isSecureRequest(req);
  const localHost = isLocalHost(req);

  return {
    httpOnly: true,
    path: "/",
    sameSite: localHost || !secure ? "lax" : "none",
    secure: secure && !localHost,
  };
}
