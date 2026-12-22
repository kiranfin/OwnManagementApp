import { fireEvent, screen } from "@testing-library/react-native";
import { at, lecture, lecturesView, slot, subject } from "../../test/lectureFixtures";
import { renderWithProviders as render } from "../../test/render";
import { LectureConnection, LectureSubject } from "../../types";
import * as externalApps from "../../utils/externalApps";
import { LectureOverview } from "./LectureOverview";

// Tuesday of calendar week 52.
const NOW = at(2026, 12, 22, 12);
const READ = at(2026, 12, 15).toISOString();

const backlog = () => [
  subject({ slots: [slot(at(2026, 12, 14), lecture(1, { position: 0.5, readingMinutes: 10 })), slot(at(2026, 12, 21), lecture(2)), slot(at(2026, 12, 16), null)] })
];

function show(subjects: LectureSubject[], connection: Partial<LectureConnection> = {}) {
  const view = lecturesView(subjects, connection);
  return render(
    <LectureOverview
      connection={view.connection!}
      now={NOW}
      onLink={jest.fn()}
      onReconnect={jest.fn()}
      onRetry={jest.fn()}
      onUniSettings={jest.fn()}
      retrying={false}
      subjects={subjects}
    />
  );
}

describe("LectureOverview", () => {
  afterEach(() => jest.restoreAllMocks());

  it("counts the backlog and continues the started lecture in Study", () => {
    const open = jest.spyOn(externalApps, "openExternalApp").mockResolvedValue(undefined);
    show(backlog());

    expect(screen.getByText("3")).toBeTruthy();
    expect(screen.getByText("offen, 17 Min")).toBeTruthy();
    expect(screen.getByText("1 diese Woche, 2 aus Wochen davor")).toBeTruthy();

    fireEvent.press(screen.getByText("ASE 1 weiterlesen, noch 5 Min"));

    expect(open).toHaveBeenCalledWith("study", "lecture/ase-v1?tab=read");
  });

  it("says that everything is read and offers nothing to continue", () => {
    show([subject({ slots: [slot(at(2026, 12, 14), lecture(1, { readAt: READ }))] })]);

    expect(screen.getByText("offen, alles gelesen")).toBeTruthy();
    expect(screen.queryByText(/weiterlesen|lesen,/)).toBeNull();
    expect(screen.getByText("1 gelesene Woche anzeigen")).toBeTruthy();
  });

  it("shows no number before Study reported a reading state", () => {
    show(backlog(), { hasProgress: false });

    expect(screen.getByText("Noch kein Lesestand")).toBeTruthy();
    expect(screen.queryByText("Nach Woche")).toBeNull();
    expect(screen.queryByText(/^offen/)).toBeNull();
  });

  it("offers to connect again when the key is refused", () => {
    show(backlog(), { lastError: { code: "unauthorized", message: "KiranfinStudy lehnt den Schlüssel ab" } });

    expect(screen.getByText("Neu verbinden")).toBeTruthy();
  });

  it("leaves out the weeks without lecture dates and counts the subject", () => {
    show([subject({ mode: "UNDATED", undated: [lecture(1, { readAt: READ }), lecture(2)] })]);

    expect(screen.queryByText("Nach Woche")).toBeNull();
    expect(screen.getByText("Uni Einstellungen")).toBeTruthy();
    expect(screen.getByText("1 von 2 gelesen")).toBeTruthy();
  });

  it("says so while every lecture date still lies ahead", () => {
    show([subject({ slots: [slot(at(2027, 1, 12), lecture(1))] })]);

    expect(screen.getByText("Die Vorlesungen dieses Semesters haben noch nicht angefangen.")).toBeTruthy();
    expect(screen.queryByText("Nach Woche")).toBeNull();
  });

  it("opens and closes a week from the list and from the strip", () => {
    show(backlog());

    // This week is open at first, the one before is not.
    expect(screen.getByText("Thema 2")).toBeTruthy();
    expect(screen.queryByText("Thema 1")).toBeNull();

    fireEvent.press(screen.getByText("KW 51"));
    expect(screen.getByText("Thema 1")).toBeTruthy();

    fireEvent.press(screen.getByLabelText("Kalenderwoche 51, 2 von 2 offen"));
    expect(screen.queryByText("Thema 1")).toBeNull();
  });
});
