import { HouseholdTask } from "../../types";
import { HOUSEHOLD_CATEGORY, HOUSEHOLD_LATE_CATEGORY } from "../notificationKinds";
import { buildHouseholdRequests, HOUSEHOLD_REMINDER_DAYS } from "./householdRequests";

jest.mock("expo-notifications", () => ({
  SchedulableTriggerInputTypes: { DATE: "date" }
}));

const NOW = new Date(2026, 11, 10, 12, 0);
const me = { displayName: "Kiran", id: "u1" };
const lea = { displayName: "Lea", id: "u2" };
const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute).toISOString();

function task(id: string, patch: Partial<HouseholdTask> = {}): HouseholdTask {
  return {
    assignee: null,
    description: null,
    householdId: "h1",
    icon: null,
    id,
    interval: null,
    lastCompletedAt: null,
    lastCompletedBy: null,
    nextDueAt: at(10, 13),
    recurrenceType: "WEEKLY",
    rotate: false,
    shared: true,
    title: id,
    ...patch
  };
}

const build = (tasks: HouseholdTask[], snoozes: Record<string, string> = {}) => buildHouseholdRequests(tasks, "u1", snoozes, NOW);
const bodies = (requests: ReturnType<typeof build>) => requests.map((request) => request.content.body);
const dates = (requests: ReturnType<typeof build>) => requests.map((request) => (request.trigger as { date: Date }).date);

describe("buildHouseholdRequests", () => {
  it("reminds only for routines that are for both or for the user", () => {
    const requests = build([task("beide"), task("meins", { assignee: me }), task("ihres", { assignee: lea })]);
    const taskIds = new Set(requests.map((request) => request.content.data?.itemId));
    expect([...taskIds]).toEqual(["beide", "meins"]);
  });

  it("plans one reminder per day at the due time of day, as many as the window holds", () => {
    const requests = build([task("woechentlich")]);
    expect(requests).toHaveLength(HOUSEHOLD_REMINDER_DAYS);
    expect(requests.map((request) => request.identifier)).toEqual([10, 11, 12, 13, 14, 15, 16].map((day) => `household-due-woechentlich-2026-12-${day}`));
    expect(dates(requests).every((date) => date.getHours() === 13 && date.getMinutes() === 0)).toBe(true);
  });

  it("keeps reminding an overdue routine, starting today when the time of day is still ahead", () => {
    const requests = build([task("alt", { nextDueAt: at(7, 14) })]);
    expect(dates(requests)[0]).toEqual(new Date(2026, 11, 10, 14, 0));
    expect(bodies(requests).slice(0, 3)).toEqual(["3 Tage drüber", "4 Tage drüber", "5 Tage drüber"]);
  });

  it("starts tomorrow when the time of day has already passed today", () => {
    const requests = build([task("alt", { nextDueAt: at(7, 9) })]);
    expect(dates(requests)[0]).toEqual(new Date(2026, 11, 11, 9, 0));
    expect(bodies(requests)[0]).toBe("4 Tage drüber");
  });

  it("works out the text for the day each reminder fires", () => {
    expect(bodies(build([task("heute")])).slice(0, 2)).toEqual(["Heute fällig", "1 Tag drüber"]);
  });

  it("says who is up only for the user's own assignment", () => {
    const requests = build([task("meins", { assignee: me }), task("beide")]);
    const body = (id: string) => requests.find((request) => request.content.data?.itemId === id)?.content.body;
    expect(body("meins")).toBe("Heute fällig · Du bist dran");
    expect(body("beide")).toBe("Heute fällig");
  });

  it("skips routines without a due date", () => {
    expect(build([task("offen", { nextDueAt: null })])).toEqual([]);
  });

  it("carries the due date, so a stale reminder can be told from a current one", () => {
    const [request] = build([task("a")]);
    expect(request.content.data).toMatchObject({ dueAt: at(10, 13), itemId: "a", module: "household" });
  });

  it("uses the late category from 18:30 on, which has no 'Heute Abend' button", () => {
    const category = (hour: number, minute: number) => build([task("a", { nextDueAt: at(10, hour, minute) })])[0].content.categoryIdentifier;
    expect(category(18, 29)).toBe(HOUSEHOLD_CATEGORY);
    expect(category(18, 30)).toBe(HOUSEHOLD_LATE_CATEGORY);
    expect(category(21, 0)).toBe(HOUSEHOLD_LATE_CATEGORY);
  });

  it("gives the reminders the household look", () => {
    const [request] = build([task("a")]);
    expect(request.content.subtitle).toBe("Haushalt");
    expect(request.content.data).toMatchObject({ androidSmallIcon: "ic_notification_household" });
    expect(request.trigger).toMatchObject({ channelId: "household-reminders" });
  });

  it("skips the reminders before a snooze and adds one at its time", () => {
    const requests = build([task("a")], { "household:a": at(10, 19) });
    expect(requests.map((request) => request.identifier)).toEqual([...[11, 12, 13, 14, 15, 16].map((day) => `household-due-a-2026-12-${day}`), "household-snooze-a"]);
    expect(dates(requests).at(-1)).toEqual(new Date(2026, 11, 10, 19, 0));
    expect(requests.at(-1)?.content.categoryIdentifier).toBe(HOUSEHOLD_LATE_CATEGORY);
  });

  it("ignores a snooze of a routine that was done and moved on since", () => {
    const requests = build([task("a", { nextDueAt: at(17, 13) })], { "household:a": at(10, 19) });
    expect(requests.some((request) => request.identifier === "household-snooze-a")).toBe(false);
  });

  it("ignores a snooze that has passed", () => {
    expect(build([task("a")], { "household:a": at(10, 11) }).some((request) => request.identifier === "household-snooze-a")).toBe(false);
  });
});
