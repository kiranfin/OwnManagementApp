import type { NotificationRequestInput } from "expo-notifications";
import { notificationOwner } from "./requests/dateRequest";
import { planScheduleChanges, requestFingerprint } from "./scheduleSync";

jest.mock("expo-notifications", () => ({
  SchedulableTriggerInputTypes: { DATE: "date" }
}));

const request = (identifier: string, body = "Heute fällig"): NotificationRequestInput => ({
  content: { body, data: { owner: notificationOwner }, title: identifier },
  identifier,
  trigger: { date: new Date(2026, 11, 10, 18, 0), type: "date" } as NotificationRequestInput["trigger"]
});

const pending = (identifier: string, owner: string | null = notificationOwner) => ({ content: { data: owner ? { owner } : {} }, identifier }) as Parameters<typeof planScheduleChanges>[1][number];

const known = (...requests: NotificationRequestInput[]) => new Map(requests.map((item) => [item.identifier ?? "", requestFingerprint(item)]));

describe("planScheduleChanges", () => {
  it("schedules everything once when nothing is pending", () => {
    const plan = planScheduleChanges([request("a"), request("b")], [], new Map());
    expect(plan.cancel).toEqual([]);
    expect(plan.schedule.map((item) => item.identifier)).toEqual(["a", "b"]);
  });

  it("leaves unchanged pending reminders alone", () => {
    const a = request("a");
    expect(planScheduleChanges([a], [pending("a")], known(a))).toEqual({ cancel: [], schedule: [] });
  });

  it("replaces a reminder whose content changed", () => {
    const plan = planScheduleChanges([request("a", "1 Tag drüber")], [pending("a")], known(request("a")));
    expect(plan.cancel).toEqual(["a"]);
    expect(plan.schedule.map((item) => item.identifier)).toEqual(["a"]);
  });

  it("replaces a pending reminder this process did not plan, its content is unknown", () => {
    const plan = planScheduleChanges([request("a")], [pending("a")], new Map());
    expect(plan.cancel).toEqual(["a"]);
    expect(plan.schedule).toHaveLength(1);
  });

  it("schedules a known reminder again when it is no longer pending (cancelled by a button)", () => {
    const a = request("a");
    expect(planScheduleChanges([a], [], known(a)).schedule).toEqual([a]);
  });

  it("cancels own reminders that are no longer wanted and never touches others", () => {
    const plan = planScheduleChanges([], [pending("old"), pending("push", null)], new Map());
    expect(plan).toEqual({ cancel: ["old"], schedule: [] });
  });
});
