/** Same alphabet as the backend: no 0/O and 1/I/L, so a code can be read out loud without mistakes. */
const INVITE_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export const INVITE_CODE_LENGTH = 6;

const INVITE_PATH = /\/join\/([^/?#\s]+)/i;

/** What the user typed or pasted as a code: upper case, only letters and digits of the alphabet, at most 6. */
export function normalizeInviteCode(text: string) {
  return [...text.toUpperCase()].filter((char) => INVITE_CODE_ALPHABET.includes(char)).slice(0, INVITE_CODE_LENGTH).join("");
}

/** The code of a link like `ownmanagement://join/ABC234` or `https://host/join/ABC234`, or null for any other URL. */
export function parseInviteCode(url: string | null) {
  const match = url ? INVITE_PATH.exec(url) : null;
  const code = match ? normalizeInviteCode(match[1]) : "";
  return code.length === INVITE_CODE_LENGTH ? code : null;
}

/** Message of the share sheet. The link opens the app, the code works by hand. */
export function inviteShareText(code: string, link: string) {
  return `Komm in meinen Haushalt in OwnManagement: Code ${code} oder ${link}`;
}

const DAY_NAMES = ["heute", "morgen", "übermorgen"];

/** "Gültig bis morgen, 18:30". */
export function inviteExpiryText(expiresAt: string, now: Date = new Date()) {
  const end = new Date(expiresAt);
  const startOf = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((startOf(end) - startOf(now)) / 86_400_000);
  const day = DAY_NAMES[days] ?? end.toLocaleDateString("de-DE", { day: "numeric", month: "numeric" });
  const time = `${`${end.getHours()}`.padStart(2, "0")}:${`${end.getMinutes()}`.padStart(2, "0")}`;
  return `Gültig bis ${day}, ${time}`;
}
