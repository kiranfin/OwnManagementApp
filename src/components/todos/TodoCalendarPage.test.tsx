import { render, screen } from "@testing-library/react-native";
import { pageAnchorIso } from "../../utils/calendarGrid";
import { formatDayLabel } from "../../utils/todoDates";
import { TodoCalendarPage } from "./TodoCalendarPage";

const ANCHOR = new Date(2026, 11, 1);
const TODAY = new Date(2026, 11, 18);

function firstDayLabel(offset: -1 | 0 | 1) {
  const { unmount } = render(
    <TodoCalendarPage anchorIso={pageAnchorIso("month", ANCHOR, offset)} barsReady byDay={new Map()} mode="month" onPickDay={jest.fn()} selectedDay={null} today={TODAY} todos={[]} />
  );
  const label = screen.getAllByRole("button")[0].props.accessibilityLabel as string;
  unmount();
  return label;
}

describe("TodoCalendarPage", () => {
  it("starts the shown month on the Monday before the 1st", () => {
    expect(firstDayLabel(0)).toBe(`${formatDayLabel(new Date(2026, 10, 30))}, 0 Todos`);
  });

  it("shows the month before and the month after beside it", () => {
    expect(firstDayLabel(-1)).toBe(`${formatDayLabel(new Date(2026, 9, 26))}, 0 Todos`);
    expect(firstDayLabel(1)).toBe(`${formatDayLabel(new Date(2026, 11, 28))}, 0 Todos`);
  });
});
