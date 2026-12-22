import { fireEvent, screen } from "@testing-library/react-native";
import { at, lecture } from "../../test/lectureFixtures";
import { renderWithProviders as render } from "../../test/render";
import { LectureDate } from "../../types";
import { PlacedLecture } from "../../utils/lectures";
import { LectureDateSheet } from "./LectureDateSheet";

const dates: LectureDate[] = [at(2026, 12, 1), at(2026, 12, 8), at(2026, 12, 15)].map((start, index) => ({
  endAt: start.toISOString(),
  startAt: start.toISOString(),
  uid: `u${index + 1}`
}));

const placed = (over: Parameters<typeof lecture>[1] = {}, index: number | null = 1): PlacedLecture => ({
  lecture: lecture(2, over),
  startAt: index === null ? null : dates[index].startAt,
  uid: index === null ? null : dates[index].uid
});

function show(entry: PlacedLecture) {
  const onPin = jest.fn();
  render(<LectureDateSheet dates={dates} onClose={jest.fn()} onPin={onPin} placed={entry} saving={false} />);
  return onPin;
}

describe("LectureDateSheet", () => {
  it("moves a lecture through the dates, taking the following ones along", () => {
    const onPin = show(placed());

    fireEvent.press(screen.getByLabelText("Ein Termin später"));
    expect(onPin).toHaveBeenLastCalledWith({ carries: true, uid: "u3" });

    fireEvent.press(screen.getByLabelText("Ein Termin früher"));
    expect(onPin).toHaveBeenLastCalledWith({ carries: true, uid: "u1" });
    expect(screen.queryByText("Automatisch")).toBeNull();
  });

  it("starts with the stored choice of a moved lecture and can undo the move", () => {
    const onPin = show(placed({ carries: false, pinned: true }));

    fireEvent.press(screen.getByLabelText("Ein Termin später"));
    expect(onPin).toHaveBeenLastCalledWith({ carries: false, uid: "u3" });

    fireEvent.press(screen.getByText("Automatisch"));
    expect(onPin).toHaveBeenLastCalledWith({ carries: false, uid: null });
  });

  it("can only move a lecture without a date to an earlier one", () => {
    const onPin = show(placed({}, null));

    expect(screen.getByText("Kein Termin")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Ein Termin später"));
    expect(onPin).not.toHaveBeenCalled();

    fireEvent.press(screen.getByLabelText("Ein Termin früher"));
    expect(onPin).toHaveBeenLastCalledWith({ carries: true, uid: "u3" });
  });

  it("does not offer to move a lecture whose day comes from Study", () => {
    show(placed({ dated: true }));

    expect(screen.queryByLabelText("Ein Termin später")).toBeNull();
    expect(screen.getByText("Das Datum kommt aus KiranfinStudy und lässt sich dort ändern.")).toBeTruthy();
  });
});
