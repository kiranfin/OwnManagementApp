import { QueryClient } from "@tanstack/react-query";
import { fireEvent, screen } from "@testing-library/react-native";
import { createTestQueryClient, renderWithProviders as render } from "../../test/render";
import { UniEvent, UniToday } from "../../types";
import { TodayUniWidget } from "./TodayUniWidget";

const FEEDS_OK = { failing: false, feeds: 2, lastSuccessAt: null };
const inOneHour = () => new Date(Date.now() + 3_600_000).toISOString();

function lecture(overrides: Partial<UniEvent> = {}): UniEvent {
  const startAt = inOneHour();

  return {
    abbreviation: "ASE",
    color: "BLUE",
    courseId: "c1",
    endAt: new Date(new Date(startAt).getTime() + 90 * 60_000).toISOString(),
    groupName: null,
    id: "e1",
    kind: "LECTURE",
    location: "V 38.04",
    possibleDeadline: false,
    source: "CAMPUS",
    startAt,
    title: "Advanced Software Engineering",
    topic: null,
    ...overrides
  };
}

function renderWidget(today: UniToday) {
  const queryClient: QueryClient = createTestQueryClient();
  queryClient.setQueryData(["uni", "today", undefined], today);
  const handlers = { onComplete: jest.fn(), onOpen: jest.fn() };
  render(<TodayUniWidget {...handlers} />, { queryClient });
  return { ...handlers, queryClient };
}

const empty: UniToday = { deadlines: [], nextEvent: null, nextExam: null, openAssignments: 0, status: FEEDS_OK, todayEvents: [], upcomingExams: [] };

describe("TodayUniWidget", () => {
  it("shows nothing without a calendar link", () => {
    renderWidget({ ...empty, status: { ...FEEDS_OK, feeds: 0 } });

    expect(screen.queryByText("Uni")).toBeNull();
  });

  it("shows nothing when the semester has nothing to say", () => {
    renderWidget(empty);

    expect(screen.queryByText("Uni")).toBeNull();
  });

  it("shows the next lecture on a lecture day", () => {
    const next = lecture();
    renderWidget({ ...empty, nextEvent: next, todayEvents: [next] });

    expect(screen.getByText("1 Termin heute")).toBeTruthy();
    expect(screen.getByText("ASE Vorlesung")).toBeTruthy();
    expect(screen.getByText("Als Nächstes")).toBeTruthy();
  });

  it("offers Erledigt for a submission due today and takes the row out at once", () => {
    const dueAt = new Date();
    dueAt.setHours(23, 59, 0, 0);
    const { onComplete, queryClient } = renderWidget({
      ...empty,
      deadlines: [{ abbreviation: "KTA", color: "PLUM", courseId: "c1", dueAt: dueAt.toISOString(), sourceMissingAt: null, title: "Blatt 4", todoId: "t1" }]
    });

    expect(screen.getByText("1 Abgabe heute")).toBeTruthy();

    fireEvent.press(screen.getByText("Erledigt"));

    expect(onComplete).toHaveBeenCalledWith("t1");
    expect(queryClient.getQueryData<UniToday>(["uni", "today", undefined])?.deadlines).toEqual([]);
  });

  it("opens the Uni page from the header link", () => {
    const next = lecture();
    const { onOpen } = renderWidget({ ...empty, nextEvent: next, todayEvents: [next] });

    fireEvent.press(screen.getByText("Alle"));

    expect(onOpen).toHaveBeenCalled();
  });

  it("tells when the sync does not work", () => {
    const next = lecture();
    renderWidget({ ...empty, nextEvent: next, status: { ...FEEDS_OK, failing: true }, todayEvents: [next] });

    expect(screen.getByText("Sync klappt gerade nicht, die Daten können alt sein")).toBeTruthy();
  });
});
