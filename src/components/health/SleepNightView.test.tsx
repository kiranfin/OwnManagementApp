import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { SleepNight } from "../../types";
import { buildSleepOverview } from "./sleepOverview";
import { SleepNightView } from "./SleepNightView";

const NIGHT: SleepNight = {
  asleepMin: 445,
  awakenings: [],
  awakeMin: 0,
  bedAt: "2026-12-20T22:30:00.000Z",
  confidence: "OK",
  corrected: false,
  day: "2026-12-21",
  firstApp: "Wecker",
  ignored: false,
  phoneBedAt: null,
  phoneWakeAt: null,
  preSleepApps: [{ label: "Videos", min: 25 }],
  preSleepMin: 40,
  source: "PHONE",
  stages: null,
  wakeAt: "2026-12-21T05:55:00.000Z"
};

function renderView(nights: SleepNight[]) {
  const handlers = { onAdd: jest.fn(), onCorrect: jest.fn(), onReset: jest.fn() };
  const overview = buildSleepOverview(nights, "2026-12-21", 480, 0, "2026-12-21", null);
  render(<SleepNightView {...handlers} overview={overview} recent={nights} title="Letzte Nacht" />);
  return handlers;
}

describe("SleepNightView", () => {
  it("shows the length of the night, the way back to the goal and the minutes before sleep", () => {
    renderView([NIGHT]);

    expect(screen.getByLabelText("Letzte Nacht, 7 h 25 min geschlafen")).toBeTruthy();
    expect(screen.getByText(/35 min unter dem Ziel/)).toBeTruthy();
    expect(screen.getByText("40 min am Handy in der letzten Stunde")).toBeTruthy();
    expect(screen.getByText("Videos")).toBeTruthy();
  });

  it("opens the correction for the shown night", () => {
    const handlers = renderView([NIGHT]);

    fireEvent.press(screen.getByRole("button", { name: "Zeiten korrigieren" }));

    expect(handlers.onCorrect).toHaveBeenCalledWith(NIGHT);
    expect(screen.queryByRole("button", { name: "Zurücksetzen" })).toBeNull();
  });

  it("offers to reset a corrected night", () => {
    const handlers = renderView([{ ...NIGHT, corrected: true, source: "MANUAL" }]);

    fireEvent.press(screen.getByRole("button", { name: "Zurücksetzen" }));

    expect(handlers.onReset).toHaveBeenCalled();
  });

  it("says that no night was found and lets the user add one", () => {
    const handlers = renderView([{ ...NIGHT, ignored: true }]);

    expect(screen.getByText("Keine Nacht erkannt")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "Nacht eintragen" }));

    expect(handlers.onAdd).toHaveBeenCalled();
  });

  it("compares the phone's estimate with the watch night in one quiet line", () => {
    renderView([{ ...NIGHT, phoneBedAt: "2026-12-20T22:40:00.000Z", phoneWakeAt: "2026-12-21T06:00:00.000Z", source: "HEALTH_CONNECT" }]);

    expect(screen.getByText("Vergleich mit der Uhr")).toBeTruthy();
    expect(screen.getByText("Uhr und Handy liegen nah beieinander")).toBeTruthy();
  });

  it("names both times when the phone and the watch are far apart", () => {
    renderView([{ ...NIGHT, phoneBedAt: "2026-12-20T19:00:00.000Z", phoneWakeAt: "2026-12-20T22:40:00.000Z", source: "HEALTH_CONNECT" }]);

    expect(screen.getByText(/^Handy \d{2}:\d{2} bis \d{2}:\d{2}, Uhr \d{2}:\d{2} bis \d{2}:\d{2}$/)).toBeTruthy();
  });

  it("shows no comparison for a night from the phone", () => {
    renderView([NIGHT]);

    expect(screen.queryByText(/Vergleich mit/)).toBeNull();
  });

  it("hints quietly at an unsure night without asking anything", () => {
    renderView([{ ...NIGHT, confidence: "UNSURE" }]);

    expect(screen.getByText(/eine Schätzung/)).toBeTruthy();
  });
});
