import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { Todo } from "../../types";
import { UniDeadlineRow } from "./UniDeadlineRow";

const NOW = new Date(2026, 11, 14, 10, 0);
const DUE = new Date(2026, 11, 20, 23, 59).toISOString();

function makeTodo(overrides: Partial<Todo> = {}): Todo {
  return {
    area: "UNI",
    calendarEnabled: false,
    category: null,
    completedAt: null,
    description: null,
    endAt: DUE,
    id: "t1",
    priorityLane: "UNI_WORK",
    reminderAt: null,
    startAt: DUE,
    status: "OPEN",
    title: "Blatt 4",
    uniCourseId: "c1",
    ...overrides
  };
}

describe("UniDeadlineRow", () => {
  it("shows the title, the course chip and the countdown", () => {
    render(<UniDeadlineRow course={{ abbreviation: "KTA", color: "PLUM" }} now={NOW} onOpen={jest.fn()} onToggle={jest.fn()} todo={makeTodo()} />);

    expect(screen.getByText("Blatt 4")).toBeTruthy();
    expect(screen.getByText("KTA")).toBeTruthy();
    expect(screen.getByText("6 Tage")).toBeTruthy();
  });

  it("ticks the submission off", () => {
    const onToggle = jest.fn();
    const todo = makeTodo();
    render(<UniDeadlineRow now={NOW} onOpen={jest.fn()} onToggle={onToggle} todo={todo} />);

    fireEvent.press(screen.getByLabelText("Als erledigt markieren"));

    expect(onToggle).toHaveBeenCalledWith(todo);
  });

  it("says quietly when ILIAS no longer lists the deadline", () => {
    render(<UniDeadlineRow now={NOW} onOpen={jest.fn()} onToggle={jest.fn()} todo={makeTodo({ sourceMissingAt: "2026-12-13T10:00:00.000Z" })} />);

    expect(screen.getByText("Nicht mehr in ILIAS")).toBeTruthy();
  });

  it("offers to reopen a finished submission", () => {
    render(<UniDeadlineRow now={NOW} onOpen={jest.fn()} onToggle={jest.fn()} todo={makeTodo({ status: "DONE" })} />);

    expect(screen.getByLabelText("Wieder öffnen")).toBeTruthy();
    expect(screen.getByText("erledigt")).toBeTruthy();
  });
});
