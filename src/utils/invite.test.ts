import { inviteExpiryText, inviteShareText, normalizeInviteCode, parseInviteCode } from "./invite";

describe("normalizeInviteCode", () => {
  it("upper cases, drops spaces and characters outside the alphabet, and stops at six", () => {
    expect(normalizeInviteCode("abc 234")).toBe("ABC234");
    expect(normalizeInviteCode("a0b1c-2D3E4F5")).toBe("ABC2D3");
  });
});

describe("parseInviteCode", () => {
  it("reads the code of an invite link", () => {
    expect(parseInviteCode("ownmanagement://join/abc234")).toBe("ABC234");
    expect(parseInviteCode("ownmanagement-dev://join/K7M2PX?x=1")).toBe("K7M2PX");
    expect(parseInviteCode("https://example.com/join/K7M2PX")).toBe("K7M2PX");
  });

  it("ignores other links and incomplete codes", () => {
    expect(parseInviteCode(null)).toBeNull();
    expect(parseInviteCode("ownmanagement://haushalt")).toBeNull();
    expect(parseInviteCode("ownmanagement://join/ABC")).toBeNull();
  });
});

describe("inviteShareText", () => {
  it("carries the code and the link", () => {
    expect(inviteShareText("ABC234", "https://example.com/join/ABC234")).toBe(
      "Komm in meinen Haushalt in OwnManagement: Code ABC234 oder https://example.com/join/ABC234"
    );
  });
});

describe("inviteExpiryText", () => {
  const now = new Date(2026, 11, 8, 9, 0);

  it("names today, tomorrow and the day after", () => {
    expect(inviteExpiryText(new Date(2026, 11, 8, 18, 30).toISOString(), now)).toBe("Gültig bis heute, 18:30");
    expect(inviteExpiryText(new Date(2026, 11, 9, 18, 30).toISOString(), now)).toBe("Gültig bis morgen, 18:30");
    expect(inviteExpiryText(new Date(2026, 11, 10, 9, 5).toISOString(), now)).toBe("Gültig bis übermorgen, 09:05");
  });
});
