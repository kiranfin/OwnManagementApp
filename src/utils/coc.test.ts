import type { CocPlayer, CocWar, CocWarSide } from "../types";
import { attackPlan, cocSummary, displayTag, formatCountdown, formatDestruction, normalizeTag, pathTag, openAttacks, ownSide, warPhase } from "./coc";

const NOW = new Date("2026-12-10T12:00:00.000Z");

function side(tag: string, name: string, stars: number, destruction: number, members: { attacks: number; tag: string }[] = []): CocWarSide {
  return {
    destructionPercentage: destruction,
    members: members.map((member) => ({ attacks: Array.from({ length: member.attacks }, () => ({})), tag: member.tag })),
    name,
    stars,
    tag
  };
}

function war(overrides: Partial<CocWar> = {}): CocWar {
  return {
    attacksPerMember: 2,
    clan: side("#2CC0", "Unser Clan", 12, 87.54, [{ attacks: 0, tag: "#PLYQ" }, { attacks: 2, tag: "#PLYG" }]),
    endTime: "2026-12-10T17:12:00.000Z",
    fetchedAt: "2026-12-10T11:58:00.000Z",
    opponent: side("#2CC8", "Gegner", 9, 64),
    startTime: "2026-12-09T17:12:00.000Z",
    state: "inWar",
    teamSize: 15,
    ...overrides
  };
}

const player: CocPlayer = {
  clan: { name: "Unser Clan", tag: "#2CC0" },
  fetchedAt: "2026-12-10T11:58:00.000Z",
  league: { name: "Alte Liga" },
  leagueTier: { name: "Titan 2" },
  name: "Kiran",
  tag: "#PLYQ",
  townHallLevel: 16,
  trophies: 5120
};

describe("tags", () => {
  it("normalizes input with hash, lower case, spaces and letter O", () => {
    expect(normalizeTag(" #p y l o ")).toBe("PYL0");
    expect(normalizeTag("2PP")).toBe("2PP");
  });

  it("rejects invalid tags", () => {
    expect(normalizeTag("AB")).toBeNull();
    expect(normalizeTag("#ZZZZ")).toBeNull();
    expect(normalizeTag("")).toBeNull();
  });

  it("sends the tag without hash in a url path and displays it with hash", () => {
    expect(pathTag("#2pp")).toBe("2PP");
    expect(displayTag("2PP")).toBe("#2PP");
  });
});

describe("warPhase", () => {
  it("is none without a war or when not in war", () => {
    expect(warPhase(null, NOW).phase).toBe("none");
    expect(warPhase(war({ state: "notInWar" }), NOW).phase).toBe("none");
  });

  it("lets the times win over the state", () => {
    expect(warPhase(war({ state: "preparation", startTime: "2026-12-10T10:00:00.000Z" }), NOW).phase).toBe("inWar");
    expect(warPhase(war({ endTime: "2026-12-10T11:00:00.000Z" }), NOW).phase).toBe("ended");
  });

  it("counts down to the start in preparation and to the end in the battle", () => {
    const preparation = warPhase(war({ startTime: "2026-12-10T15:00:00.000Z", state: "preparation" }), NOW);
    expect(preparation).toMatchObject({ deadline: "2026-12-10T15:00:00.000Z", phase: "preparation", remainingMs: 3 * 3_600_000 });
    expect(warPhase(war(), NOW).remainingMs).toBe(5 * 3_600_000 + 12 * 60_000);
  });
});

describe("ownSide and openAttacks", () => {
  it("swaps the sides when our clan is the opponent (CWL)", () => {
    const swapped = war({ clan: side("#2CC8", "Gegner", 9, 64), opponent: side("#2CC0", "Unser Clan", 12, 87) });
    expect(ownSide(swapped, "#2cc0").own.name).toBe("Unser Clan");
    expect(ownSide(war(), "2CC0").own.name).toBe("Unser Clan");
  });

  it("treats the clan side as ours without a usable clan tag", () => {
    expect(ownSide(war(), null).own.tag).toBe("#2CC0");
    expect(ownSide(war({ opponent: side("#2CC8", "Gegner", 9, 64) }), "invalid!").own.tag).toBe("#2CC0");
  });

  it("counts open attacks of a member and returns null for a stranger", () => {
    const current = war();
    expect(openAttacks(current.clan, 2, "#PLYQ")).toBe(2);
    expect(openAttacks(current.clan, 2, "#PLYG")).toBe(0);
    expect(openAttacks(current.clan, 2, "#PLYR")).toBeNull();
  });
});

describe("formatting", () => {
  it("formats the countdown", () => {
    expect(formatCountdown(5 * 3_600_000 + 12 * 60_000)).toBe("5 Std 12 Min");
    expect(formatCountdown(26 * 3_600_000)).toBe("1 Tag 2 Std");
    expect(formatCountdown(8 * 60_000)).toBe("8 Min");
    expect(formatCountdown(10_000)).toBe("1 Min");
  });

  it("formats destruction with one decimal at most", () => {
    expect(formatDestruction(87.54)).toBe("87,5 %");
    expect(formatDestruction(64)).toBe("64 %");
  });
});

describe("cocSummary", () => {
  it("shows the battle day with stars, countdown and open attacks", () => {
    const summary = cocSummary(player, { cwlRound: null, war: war() }, NOW);

    expect(summary.profile).toEqual({ clanName: "Unser Clan", leagueName: "Titan 2", name: "Kiran", townHall: 16, trophies: 5120 });
    expect(summary.war).toMatchObject({
      countdown: "endet in 5 Std 12 Min",
      openAttackCount: 2,
      openAttacksText: "2 Angriffe offen",
      opponent: { destruction: 64, destructionText: "64 %", name: "Gegner", stars: 9 },
      own: { destruction: 87.54, destructionText: "87,5 %", name: "Unser Clan", stars: 12 },
      phaseLabel: "Kampftag",
      roundLabel: null,
      stars: "12 : 9"
    });
  });

  it("says when all attacks are done and uses singular for one", () => {
    const done = war({ clan: side("#2CC0", "Unser Clan", 3, 50, [{ attacks: 2, tag: "#PLYQ" }]) });
    expect(cocSummary(player, { cwlRound: null, war: done }, NOW).war?.openAttacksText).toBe("Alle Angriffe gemacht");
    const one = war({ clan: side("#2CC0", "Unser Clan", 3, 50, [{ attacks: 1, tag: "#PLYQ" }]) });
    expect(cocSummary(player, { cwlRound: null, war: one }, NOW).war?.openAttacksText).toBe("1 Angriff offen");
  });

  it("shows preparation without open attacks and marks CWL with the round", () => {
    const preparation = war({ startTime: "2026-12-10T15:00:00.000Z", state: "preparation" });
    expect(cocSummary(player, { cwlRound: 3, war: preparation }, NOW).war).toMatchObject({
      countdown: "startet in 3 Std 0 Min",
      openAttacksText: null,
      phaseLabel: "Vorbereitung",
      phaseProgress: null,
      roundLabel: "Ligakrieg, Runde 3 von 7"
    });
  });

  it("has no war part without a war and falls back to the old league field", () => {
    const old = { ...player, leagueTier: null };
    const summary = cocSummary(old, null, NOW);
    expect(summary.war).toBeNull();
    expect(summary.profile.leagueName).toBe("Alte Liga");
  });

  it("shows an ended war without countdown", () => {
    const ended = war({ endTime: "2026-12-10T11:00:00.000Z", state: "warEnded" });
    expect(cocSummary(player, { cwlRound: null, war: ended }, NOW).war).toMatchObject({ countdown: null, phaseLabel: "Krieg beendet", openAttacksText: null });
  });
});

describe("battle day progress", () => {
  it("is the passed share of the battle day", () => {
    // Battle day from 17:12 yesterday to 17:12 today, 12:00 is 18 h 48 min in.
    expect(cocSummary(player, { cwlRound: null, war: war() }, NOW).war?.phaseProgress).toBeCloseTo(0.783, 3);
  });
});

describe("attackPlan", () => {
  function planFor(input: CocWar, cwlRound: number | null = null) {
    const summary = cocSummary(player, { cwlRound, war: input }, NOW).war;
    if (!summary) throw new Error("expected a war");
    return attackPlan(summary);
  }

  it("shows open slots on the battle day as a warning", () => {
    expect(planFor(war())).toEqual({ detail: "2 Angriffe pro Spieler, 15 gegen 15", slots: ["open", "open"], title: "2 Angriffe offen", tone: "warning" });
  });

  it("fills the done attacks first and turns green when all are made", () => {
    const one = war({ clan: side("#2CC0", "Unser Clan", 3, 50, [{ attacks: 1, tag: "#PLYQ" }]) });
    expect(planFor(one)?.slots).toEqual(["done", "open"]);
    const done = war({ clan: side("#2CC0", "Unser Clan", 3, 50, [{ attacks: 2, tag: "#PLYQ" }]) });
    expect(planFor(done)).toMatchObject({ slots: ["done", "done"], tone: "success" });
  });

  it("says when the player is not in the line up and has nothing after the war", () => {
    const without = war({ clan: side("#2CC0", "Unser Clan", 3, 50, [{ attacks: 0, tag: "#PLYG" }]) });
    expect(planFor(without)).toMatchObject({ slots: [], title: "Du bist nicht im Aufgebot" });
    const ended = war({ endTime: "2026-12-10T11:00:00.000Z", state: "warEnded" });
    expect(planFor(ended)).toBeNull();
  });

  it("shows neutral open slots in preparation, one per attack of a league war", () => {
    const preparation = war({ attacksPerMember: 1, startTime: "2026-12-10T15:00:00.000Z", state: "preparation" });
    expect(planFor(preparation, 2)).toEqual({ detail: "1 Angriff pro Spieler, 15 gegen 15", slots: ["open"], title: "Angriffe ab dem Kampftag", tone: "neutral" });
  });
});
