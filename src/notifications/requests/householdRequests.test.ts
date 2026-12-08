import { HouseholdTask } from "../../types";
import { buildHouseholdRequests } from "./householdRequests";

jest.mock("expo-notifications", () => ({
  SchedulableTriggerInputTypes: { DATE: "date" }
}));

const me = { displayName: "Kiran", id: "u1" };
const lea = { displayName: "Lea", id: "u2" };
const inOneHour = new Date(Date.now() + 60 * 60 * 1000).toISOString();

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
    nextDueAt: inOneHour,
    recurrenceType: "WEEKLY",
    rotate: false,
    shared: true,
    title: id,
    ...patch
  };
}

describe("buildHouseholdRequests", () => {
  it("reminds only for routines that are for both or for the user", () => {
    const requests = buildHouseholdRequests([task("beide"), task("meins", { assignee: me }), task("ihres", { assignee: lea })], "u1");
    expect(requests.map((request) => request.identifier)).toEqual(["household-due-beide", "household-due-meins"]);
  });

  it("skips routines that are already due", () => {
    expect(buildHouseholdRequests([task("alt", { nextDueAt: new Date(Date.now() - 1000).toISOString() })], "u1")).toEqual([]);
  });
});
