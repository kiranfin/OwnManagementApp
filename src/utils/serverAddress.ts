/** Only the PC itself may be reached without encryption. */
const LOCAL_HOSTS = ["localhost", "127.0.0.1"];
const ADDRESS_PATTERN = /^(https?):\/\/([a-z0-9.-]+)(:\d{1,5})?(\/[^\s?#]*)?$/i;

/**
 * The base url of the API for what the user typed: "example.com" gives "https://example.com/api", a prefix like
 * "example.com/own" is kept. Null when it is no address the app may talk to.
 */
export function toApiUrl(input: string): string | null {
  const trimmed = input.trim();
  const withScheme = /^[a-z]+:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const match = ADDRESS_PATTERN.exec(withScheme);
  if (!match) return null;

  const [, scheme, host, port = "", path = ""] = match;
  const local = LOCAL_HOSTS.includes(host.toLowerCase());
  if (!local && (scheme.toLowerCase() !== "https" || !host.includes("."))) return null;

  const prefix = path.replace(/\/+$/, "").replace(/\/api$/i, "");
  return `${scheme.toLowerCase()}://${host.toLowerCase()}${port}${prefix}/api`;
}
