import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders } from "../../test/render";
import { NO_REPEAT } from "./recurrence";
import { RepeatSheet } from "./RepeatSheet";

/** 2026-12-14 is a Monday. */
const START = "2026-12-14";

function renderSheet(value = NO_REPEAT, startDate = START) {
  const onConfirm = jest.fn();
  renderWithProviders(<RepeatSheet onClose={jest.fn()} onConfirm={onConfirm} startDate={startDate} value={value} visible />);
  return onConfirm;
}

describe("RepeatSheet", () => {
  it("starts a weekly rule on the weekday of the todo and adds more days", () => {
    const onConfirm = renderSheet();

    fireEvent.press(screen.getByRole("radio", { name: "Wöchentlich" }));
    fireEvent.press(screen.getByRole("button", { name: "Do" }));
    expect(screen.getByText("Jeden Mo und Do")).toBeTruthy();

    fireEvent.press(screen.getByRole("button", { name: "Übernehmen" }));
    expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({ type: "WEEKLY", weekdays: [1, 4] }));
  });

  it("names the day of a monthly rule", () => {
    renderSheet();

    fireEvent.press(screen.getByRole("radio", { name: "Monatlich" }));

    expect(screen.getByText("Jeden Monat am 14.")).toBeTruthy();
  });

  it("asks for a date before a todo can repeat", () => {
    const onConfirm = renderSheet(NO_REPEAT, "");

    fireEvent.press(screen.getByRole("radio", { name: "Täglich" }));
    fireEvent.press(screen.getByRole("button", { name: "Übernehmen" }));

    expect(screen.getByText("Zum Wiederholen braucht das Todo ein Datum.")).toBeTruthy();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
