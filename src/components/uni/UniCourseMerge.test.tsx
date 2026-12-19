import { fireEvent, screen } from "@testing-library/react-native";
import * as alertStore from "../../store/alert.store";
import { renderWithProviders as render } from "../../test/render";
import { UniCourse } from "../../types";
import { UniCourseMerge } from "./UniCourseMerge";

function makeCourse(overrides: Partial<UniCourse>): UniCourse {
  return {
    abbreviation: "ASE",
    archived: false,
    color: "BLUE",
    deadlineCount: 0,
    exam: null,
    flags: [],
    iliasObjects: [],
    id: "lecture",
    kinds: ["LECTURE"],
    noDeadlines: false,
    openDeadlineCount: 0,
    slots: [],
    title: "Advanced Software Engineering",
    ...overrides
  };
}

describe("UniCourseMerge", () => {
  const exercise = makeCourse({ abbreviation: "ASEÜ", id: "exercise", kinds: ["EXERCISE"], title: "Advanced Software Engineering Übung" });

  afterEach(() => jest.restoreAllMocks());

  it("shows nothing when there is no other course", () => {
    render(<UniCourseMerge course={exercise} onMerge={jest.fn()} others={[]} />);

    expect(screen.queryByText("Mit anderem Fach zusammenführen")).toBeNull();
  });

  it("asks before it merges and merges only after the confirmation", () => {
    const alert = jest.spyOn(alertStore, "showAlert").mockImplementation(() => undefined);
    const onMerge = jest.fn();
    const lecture = makeCourse({});
    render(<UniCourseMerge course={exercise} onMerge={onMerge} others={[lecture]} />);

    fireEvent.press(screen.getByText("Mit anderem Fach zusammenführen"));
    fireEvent.press(screen.getByText("Advanced Software Engineering"));

    expect(onMerge).not.toHaveBeenCalled();
    expect(alert).toHaveBeenCalledTimes(1);

    const buttons = alert.mock.calls[0][2] ?? [];
    buttons.find((button) => button.text === "Zusammenführen")?.onPress?.();

    expect(onMerge).toHaveBeenCalledWith(lecture);
  });
});
