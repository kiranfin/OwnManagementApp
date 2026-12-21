import { SleepAwakening, SleepNightInput, SleepStage, SleepStageKind } from "../types";

const MS_PER_MIN = 60_000;
/** Sessions less than this apart belong to one night (a watch splits a night when it is taken off for a moment). */
const JOIN_GAP_MS = 60 * MS_PER_MIN;
const MIN_NIGHT_MS = 180 * MS_PER_MIN;
const MAX_AWAKENINGS = 40;
const MAX_STAGES = 500;

/** The Health Connect sleep stage numbers (`SleepStageType`). */
const STAGE_KINDS: Record<number, SleepStageKind | undefined> = { 1: "awake", 2: "light", 3: "awake", 4: "light", 5: "deep", 6: "rem" };

export type SessionLike = { endTime: string; stages?: { endTime: string; stage: number; startTime: string }[]; startTime: string };

type Block = { end: number; kind: SleepStageKind; start: number };

function blocksOf(session: SessionLike): Block[] {
  return (session.stages ?? []).flatMap((stage) => {
    const kind = STAGE_KINDS[stage.stage];
    return kind ? [{ end: Date.parse(stage.endTime), kind, start: Date.parse(stage.startTime) }] : [];
  });
}

/** Sessions that start inside the window, joined where they follow each other closely. */
function joinSessions(sessions: SessionLike[], from: number, to: number) {
  const inWindow = sessions.filter((session) => Date.parse(session.startTime) >= from && Date.parse(session.startTime) < to).sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));
  const groups: SessionLike[][] = [];
  for (const session of inWindow) {
    const group = groups[groups.length - 1];
    if (group && Date.parse(session.startTime) - Date.parse(group[group.length - 1].endTime) <= JOIN_GAP_MS) group.push(session);
    else groups.push([session]);
  }
  return groups;
}

/**
 * The night a watch wrote to Health Connect: the longest group of sessions that start inside the window, with the stages as
 * the app draws them. Null when there is no night of at least three hours.
 */
export function nightFromSessions(sessions: SessionLike[], from: number, to: number, clientId: string): SleepNightInput | null {
  const spans = joinSessions(sessions, from, to).map((group) => ({ end: Date.parse(group[group.length - 1].endTime), group, start: Date.parse(group[0].startTime) }));
  const best = spans.sort((a, b) => b.end - b.start - (a.end - a.start))[0];
  if (!best || best.end - best.start < MIN_NIGHT_MS) return null;

  const blocks = best.group.flatMap(blocksOf).sort((a, b) => a.start - b.start);
  const awake = blocks.filter((block) => block.kind === "awake" && block.end > block.start);
  const awakeMin = Math.round(awake.reduce((sum, block) => sum + (block.end - block.start), 0) / MS_PER_MIN);
  const awakenings: SleepAwakening[] = awake
    .map((block) => ({ at: new Date(block.start).toISOString(), min: Math.max(1, Math.round((block.end - block.start) / MS_PER_MIN)) }))
    .sort((a, b) => b.min - a.min)
    .slice(0, MAX_AWAKENINGS)
    .sort((a, b) => a.at.localeCompare(b.at));
  const stages: SleepStage[] = blocks.slice(0, MAX_STAGES).map((block) => ({ endAt: new Date(block.end).toISOString(), stage: block.kind, startAt: new Date(block.start).toISOString() }));

  return {
    asleepMin: Math.max(0, Math.round((best.end - best.start) / MS_PER_MIN) - awakeMin),
    awakenings,
    awakeMin,
    bedAt: new Date(best.start).toISOString(),
    clientId,
    confidence: "OK",
    source: "HEALTH_CONNECT",
    stages: stages.length > 0 ? stages : undefined,
    wakeAt: new Date(best.end).toISOString()
  };
}
