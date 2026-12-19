const SEGMENT_COUNT = 3;
const MS_PER_SECOND = 1000;

function decodeBase64Url(value: string) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  return atob(base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "="));
}

/** The `exp` claim of a JWT in milliseconds, or null when the token is not a readable JWT. */
function expiryOf(token: string) {
  const parts = token.split(".");
  if (parts.length !== SEGMENT_COUNT) return null;

  try {
    const payload = JSON.parse(decodeBase64Url(parts[1])) as { exp?: unknown };
    return typeof payload.exp === "number" ? payload.exp * MS_PER_SECOND : null;
  } catch {
    return null;
  }
}

/**
 * Whether the access token ends within `ms` (or already ended). The signature is not checked, the backend does that;
 * this only decides if a refresh should go first. A token without a readable expiry counts as not expiring, so the
 * normal 401 retry stays the fallback.
 */
export function expiresWithin(token: string, ms: number, now = Date.now()) {
  const expiry = expiryOf(token);
  return expiry !== null && expiry - now <= ms;
}
