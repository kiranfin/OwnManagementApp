import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { UniCourse } from "../../types";
import { UniSubjectList } from "./UniSubjectList";

function makeCourse(overrides: Partial<UniCourse>): UniCourse {
  return {
    abbreviation: "OPT",
    archived: false,
    color: "RED",
    deadlineCount: 0,
    exam: null,
    flags: [],
    iliasObjects: [],
    id: "c1",
    kinds: ["LECTURE", "EXERCISE"],
    noDeadlines: false,
    openDeadlineCount: 0,
    slots: [],
    title: "Optische Phänomene",
    ...overrides
  };
}

function renderList(courses: UniCourse[]) {
  const handlers = { onAdd: jest.fn(), onCreateDeadline: jest.fn(), onNoDeadlines: jest.fn(), onOpen: jest.fn() };
  render(<UniSubjectList courses={courses} {...handlers} />);
  return handlers;
}

describe("UniSubjectList", () => {
  it("shows the kinds and the coverage under a course and opens it", () => {
    const course = makeCourse({ deadlineCount: 4, id: "ase", title: "Advanced Software Engineering" });
    const { onOpen } = renderList([course]);

    expect(screen.getByText("Vorlesung, Übung")).toBeTruthy();
    expect(screen.getByText("4 Abgaben aus ILIAS")).toBeTruthy();

    fireEvent.press(screen.getByText("Advanced Software Engineering"));

    expect(onOpen).toHaveBeenCalledWith(course);
  });

  it("offers to add a course by hand", () => {
    const { onAdd } = renderList([makeCourse({})]);

    fireEvent.press(screen.getByText("Fach hinzufügen"));

    expect(onAdd).toHaveBeenCalled();
  });

  it("warns about a course without deadlines from ILIAS and lets the user answer", () => {
    const course = makeCourse({ flags: ["NO_DEADLINES_FROM_ILIAS"] });
    const { onCreateDeadline, onNoDeadlines } = renderList([course]);

    expect(screen.getByText("Optische Phänomene: keine Abgaben aus ILIAS")).toBeTruthy();

    fireEvent.press(screen.getByText("Abgabe anlegen"));
    fireEvent.press(screen.getByText("Hat keine Abgaben"));

    expect(onCreateDeadline).toHaveBeenCalledWith(course);
    expect(onNoDeadlines).toHaveBeenCalledWith(course);
  });

  it("shows no warning once the user said the course has no submissions", () => {
    renderList([makeCourse({ flags: ["NO_DEADLINES_FROM_ILIAS"], noDeadlines: true })]);

    expect(screen.queryByText("Optische Phänomene: keine Abgaben aus ILIAS")).toBeNull();
  });
});
