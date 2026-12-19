import { expiresWithin } from "./jwt";

const NOW = 1_800_000_000_000;

const base64Url = (text: string) => btoa(text).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

function tokenWithExp(exp: number) {
  const encode = (value: object) => base64Url(JSON.stringify(value));
  return `${encode({ alg: "HS256" })}.${encode({ exp })}.signature`;
}

describe("expiresWithin", () => {
  it("is true when the token ends inside the window", () => {
    expect(expiresWithin(tokenWithExp(NOW / 1000 + 30), 60_000, NOW)).toBe(true);
  });

  it("is true for a token that already ended", () => {
    expect(expiresWithin(tokenWithExp(NOW / 1000 - 5), 60_000, NOW)).toBe(true);
  });

  it("is false when the token lasts longer than the window", () => {
    expect(expiresWithin(tokenWithExp(NOW / 1000 + 600), 60_000, NOW)).toBe(false);
  });

  it("is false for anything that is not a readable JWT", () => {
    expect(expiresWithin("not-a-token", 60_000, NOW)).toBe(false);
    expect(expiresWithin("a.%%%.c", 60_000, NOW)).toBe(false);
    expect(expiresWithin(`a.${base64Url("{}")}.c`, 60_000, NOW)).toBe(false);
  });
});
