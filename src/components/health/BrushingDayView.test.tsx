import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { BrushingSession } from "../../types";
import { sessionsByDay } from "../../utils/brushing";
import { BrushingDayView, BrushRow } from "./BrushingDayView";
import { brushingDayText } from "./brushingText";

const DAY = "2026-12-28";

function session(overrides: Partial<BrushingSession>): BrushingSession {
  return {
    avgPressureMn: 1900,
    batteryEnd: 80,
    clientId: "brush-1",
    day: DAY,
    durationSec: 125,
    highPressureSec: 0,
    id: "1",
    lowPressureSec: 10,
    maxPressureMn: 3100,
    mode: 0,
    source: "BRUSH",
    startedAt: new Date(2026, 11, 28, 7, 12).toISOString(),
    ...overrides
  };
}

function renderDay(sessions: BrushingSession[], brush: BrushRow = null) {
  const handlers = { onAdd: jest.fn(), onOpen: jest.fn(), onOpenBrush: jest.fn() };
  const text = brushingDayText(sessionsByDay(sessions), DAY, DAY, 2);
  render(<BrushingDayView {...handlers} brush={brush} goalSec={120} perDay={2} sessions={sessions} text={text} />);
  return handlers;
}

describe("BrushingDayView", () => {
  it("says what is still missing and shows duration and pressure of a brushing", () => {
    renderDay([session({ durationSec: 98, highPressureSec: 12 })]);

    expect(screen.getByLabelText("1 mal geputzt, Abends fehlt noch")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Morgens, 07:12 Uhr, 1:38 Minuten, 22 s zu kurz" })).toBeTruthy();
    expect(screen.getByText("12 s zu viel Druck")).toBeTruthy();
    expect(screen.getByText("zu wenig Druck")).toBeTruthy();
  });

  it("marks a typed brushing and leaves out the pressure colors", () => {
    renderDay([session({ avgPressureMn: null, highPressureSec: null, lowPressureSec: null, source: "MANUAL" })]);

    expect(screen.getByText("Von Hand eingetragen")).toBeTruthy();
    expect(screen.queryByText("zu wenig Druck")).toBeNull();
  });

  it("opens a brushing, the entry sheet and the toothbrush", () => {
    const shown = session({});
    const handlers = renderDay([shown], { subtitle: "Akku 80 %", title: "Oral-B iO" });

    fireEvent.press(screen.getByRole("button", { name: /Morgens/ }));
    fireEvent.press(screen.getByRole("button", { name: /Putzen nachtragen/ }));
    fireEvent.press(screen.getByRole("button", { name: /Oral-B iO/ }));

    expect(handlers.onOpen).toHaveBeenCalledWith(shown);
    expect(handlers.onAdd).toHaveBeenCalled();
    expect(handlers.onOpenBrush).toHaveBeenCalled();
  });
});
