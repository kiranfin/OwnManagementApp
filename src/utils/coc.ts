import type { CocPlayer, CocWar, CocWarResult, CocWarSide } from "../types";

const TAG_ALPHABET = "0289PYLQGRJCUV";
const TAG_PATTERN = new RegExp(`^[${TAG_ALPHABET}]{3,14}$`);

/**
 * Normalizes a typed tag to the form without `#`. Accepts a leading `#`, lower case, spaces and the letter O instead
 * of the digit 0. Returns null when the result is not a valid tag.
 */
export function normalizeTag(input: string): string | null {
  const cleaned = input.trim().replace(/^#+/, "").replace(/\s+/g, "").toUpperCase().replace(/O/g, "0");
  return TAG_PATTERN.test(cleaned) ? cleaned : null;
}

/** Tag for a url path: `%23` instead of `#`. */
export function encodeTag(tag: string): string {
  return `%23${normalizeTag(tag) ?? tag.replace(/^#+/, "")}`;
}

/** Tag with a leading `#` for display. */
export function displayTag(tag: string): string {
  return `#${tag.replace(/^#+/, "")}`;
}

export type WarPhase = "none" | "preparation" | "inWar" | "ended";

type WarPhaseInfo = {
  /** When the current phase ends (start of the battle day or end of the war). */
  deadline: string | null;
  phase: WarPhase;
  remainingMs: number;
};

type WarTimes = Pick<CocWar, "endTime" | "startTime" | "state">;

/** The phase of a war. The times win over `state`, because the API switches the state late. */
export function warPhase(war: WarTimes | null | undefined, now: Date): WarPhaseInfo {
  if (!war || war.state === "notInWar") return { deadline: null, phase: "none", remainingMs: 0 };
  const nowMs = now.getTime();
  const start = war.startTime ? new Date(war.startTime).getTime() : null;
  const end = war.endTime ? new Date(war.endTime).getTime() : null;

  if (war.state === "warEnded" || (end !== null && nowMs >= end)) {
    return { deadline: null, phase: "ended", remainingMs: 0 };
  }
  if (war.state === "inWar" || (start !== null && nowMs >= start)) {
    return { deadline: war.endTime, phase: "inWar", remainingMs: end === null ? 0 : Math.max(0, end - nowMs) };
  }
  return { deadline: war.startTime, phase: "preparation", remainingMs: start === null ? 0 : Math.max(0, start - nowMs) };
}

/** Our side and the opponent. In CWL our clan can be either side, without a match `clan` counts as ours. */
export function ownSide(war: Pick<CocWar, "clan" | "opponent">, clanTag: string | null): { opponent: CocWarSide; own: CocWarSide } {
  const ownTag = clanTag === null ? null : normalizeTag(clanTag);
  const swapped = ownTag !== null && normalizeTag(war.opponent.tag) === ownTag;
  return swapped ? { opponent: war.clan, own: war.opponent } : { opponent: war.opponent, own: war.clan };
}

/** Attacks the player still has in the war. Null when the player does not take part. */
export function openAttacks(own: CocWarSide, attacksPerMember: number, playerTag: string): number | null {
  const tag = normalizeTag(playerTag);
  if (tag === null) return null;
  const member = own.members.find((candidate) => normalizeTag(candidate.tag) === tag);
  return member ? Math.max(0, attacksPerMember - member.attacks.length) : null;
}

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** "5 Std 12 Min", "2 Tage 3 Std" or "8 Min". */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, ms);
  const days = Math.floor(total / DAY_MS);
  const hours = Math.floor((total % DAY_MS) / HOUR_MS);
  const minutes = Math.floor((total % HOUR_MS) / MINUTE_MS);
  if (days > 0) return `${days} ${days === 1 ? "Tag" : "Tage"} ${hours} Std`;
  if (hours > 0) return `${hours} Std ${minutes} Min`;
  return `${Math.max(1, minutes)} Min`;
}

/** "87,5 %" with at most one decimal. */
export function formatDestruction(value: number): string {
  return `${(Math.round(value * 10) / 10).toString().replace(".", ",")} %`;
}

const PHASE_LABELS: Record<WarPhase, string> = {
  ended: "Krieg beendet",
  inWar: "Kampftag",
  none: "Kein Krieg",
  preparation: "Vorbereitung"
};

export type CocWarSummary = {
  /** "endet in 5 Std 12 Min" or "startet in 3 Std 2 Min", null when there is nothing to count down to. */
  countdown: string | null;
  /** ISO time the countdown runs to. */
  deadline: string | null;
  destruction: string;
  isCwl: boolean;
  openAttackCount: number | null;
  /** "2 Angriffe offen" or "Alle Angriffe gemacht", only on the battle day and when the player takes part. */
  openAttacksText: string | null;
  opponentName: string;
  ownName: string;
  phase: Exclude<WarPhase, "none">;
  phaseLabel: string;
  /** "CWL Runde 3" in a league war. */
  roundLabel: string | null;
  /** "12 : 9", ours first. */
  stars: string;
  teamSize: number;
};

export type CocSummary = {
  profile: { clanName: string | null; leagueName: string | null; name: string; townHall: number; trophies: number };
  /** Null when there is no war. */
  war: CocWarSummary | null;
};

function openAttacksText(count: number | null) {
  if (count === null) return null;
  if (count === 0) return "Alle Angriffe gemacht";
  return `${count} ${count === 1 ? "Angriff" : "Angriffe"} offen`;
}

function summarizeWar(player: CocPlayer, result: CocWarResult, now: Date): CocWarSummary | null {
  const { war } = result;
  const info = warPhase(war, now);
  if (info.phase === "none") return null;

  const { opponent, own } = ownSide(war, player.clan?.tag ?? null);
  const openCount = info.phase === "inWar" ? openAttacks(own, war.attacksPerMember, player.tag) : null;
  const verb = info.phase === "inWar" ? "endet" : "startet";

  return {
    countdown: info.deadline ? `${verb} in ${formatCountdown(info.remainingMs)}` : null,
    deadline: info.deadline,
    destruction: `${formatDestruction(own.destructionPercentage)} : ${formatDestruction(opponent.destructionPercentage)}`,
    isCwl: result.cwlRound !== null,
    openAttackCount: openCount,
    openAttacksText: openAttacksText(openCount),
    opponentName: opponent.name,
    ownName: own.name,
    phase: info.phase,
    phaseLabel: PHASE_LABELS[info.phase],
    roundLabel: result.cwlRound !== null ? `CWL Runde ${result.cwlRound}` : null,
    stars: `${own.stars} : ${opponent.stars}`,
    teamSize: war.teamSize
  };
}

/** View model for the CoC screen and the Heute card: the short profile and the running war. */
export function cocSummary(player: CocPlayer, war: CocWarResult | null, now: Date): CocSummary {
  return {
    profile: {
      clanName: player.clan?.name ?? null,
      leagueName: player.leagueTier?.name ?? player.league?.name ?? null,
      name: player.name,
      townHall: player.townHallLevel,
      trophies: player.trophies
    },
    war: war ? summarizeWar(player, war, now) : null
  };
}
