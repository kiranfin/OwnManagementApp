import { act, fireEvent, screen } from "@testing-library/react-native";
import { lecturesApi } from "../../api/lectures.api";
import { at, lecture, lecturesView, slot, subject } from "../../test/lectureFixtures";
import { createTestQueryClient, renderWithProviders as render } from "../../test/render";
import { LecturesView } from "../../types";
import * as externalApps from "../../utils/externalApps";
import { TodayLecturesWidget } from "./TodayLecturesWidget";

// Tuesday of calendar week 52.
const NOW = at(2026, 12, 22, 12);
const READ = at(2026, 12, 15).toISOString();

const backlog = () =>
  lecturesView([
    subject({ slots: [slot(at(2026, 12, 14), lecture(1, { position: 0.5, readingMinutes: 10 })), slot(at(2026, 12, 21), lecture(2)), slot(at(2026, 12, 16), null)] })
  ]);

async function renderWidget(view: LecturesView) {
  jest.spyOn(lecturesApi, "sync").mockResolvedValue(view);
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(["lectures", "view", undefined], view);
  const onOpen = jest.fn();
  render(<TodayLecturesWidget onOpen={onOpen} />, { queryClient });
  // The sync of the widget only goes out after a tick.
  await act(async () => {});
  return { onOpen };
}

describe("TodayLecturesWidget", () => {
  beforeEach(() => jest.useFakeTimers({ now: NOW }));
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("shows nothing while not connected", async () => {
    await renderWidget({ ...backlog(), connection: null });

    expect(screen.queryByText("Vorlesungen")).toBeNull();
    expect(lecturesApi.sync).not.toHaveBeenCalled();
  });

  it("shows nothing before Study reported a reading state, but keeps asking", async () => {
    await renderWidget(lecturesView(backlog().subjects, { hasProgress: false }));

    expect(screen.queryByText("Vorlesungen")).toBeNull();
    expect(lecturesApi.sync).toHaveBeenCalled();
  });

  it("shows nothing without a lecture date up to this week", async () => {
    await renderWidget(lecturesView([subject({ mode: "UNDATED", undated: [lecture(1)] })]));

    expect(screen.queryByText("Vorlesungen")).toBeNull();
  });

  it("counts what is open and continues the started lecture in Study", async () => {
    const open = jest.spyOn(externalApps, "openExternalApp").mockResolvedValue(undefined);
    await renderWidget(backlog());

    expect(screen.getByText("3 offen, 17 Min")).toBeTruthy();
    expect(screen.getByLabelText("Kalenderwoche 51, 2 von 2 offen")).toBeTruthy();
    expect(screen.getByText("Weiterlesen, noch 5 Min")).toBeTruthy();

    fireEvent.press(screen.getByText("Thema 1"));

    expect(open).toHaveBeenCalledWith("study", "lecture/ase-v1?tab=read");
  });

  it("says that everything is read and has no row to continue", async () => {
    await renderWidget(lecturesView([subject({ slots: [slot(at(2026, 12, 14), lecture(1, { readAt: READ }))] })]));

    expect(screen.getByText("Alles gelesen")).toBeTruthy();
    expect(screen.getByLabelText("Kalenderwoche 51, alles gelesen")).toBeTruthy();
    expect(screen.queryByText("Thema 1")).toBeNull();
  });

  it("opens the page from the header link", async () => {
    const { onOpen } = await renderWidget(backlog());

    fireEvent.press(screen.getByText("Alle"));

    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
