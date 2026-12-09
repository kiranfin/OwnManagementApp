import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { DiaryEntry } from "../../types";
import { MealSection } from "./MealSection";

const ENTRY: DiaryEntry = {
  amount: 60,
  brand: null,
  carbs: 24,
  clientId: "c1",
  comboId: null,
  day: "2026-12-10",
  fat: 1.2,
  foodId: "f1",
  id: "e1",
  kcal: 120,
  meal: "BREAKFAST",
  name: "Vollkornbrot",
  portionLabel: null,
  protein: 4.8,
  source: "FOOD",
  unit: "G"
};

function renderSection(entries: DiaryEntry[]) {
  const handlers = { onAdd: jest.fn(), onCopyFromYesterday: jest.fn(), onMenu: jest.fn(), onOpenEntry: jest.fn() };
  render(<MealSection entries={entries} kcal={entries.reduce((sum, entry) => sum + entry.kcal, 0)} meal="BREAKFAST" {...handlers} />);
  return handlers;
}

describe("MealSection", () => {
  it("offers to add or copy from yesterday while the meal is empty", () => {
    const handlers = renderSection([]);

    expect(screen.getByText("Noch nichts eingetragen")).toBeOnTheScreen();
    fireEvent.press(screen.getByText("Eintragen"));
    fireEvent.press(screen.getByText("Von gestern"));
    expect(handlers.onAdd).toHaveBeenCalled();
    expect(handlers.onCopyFromYesterday).toHaveBeenCalled();
  });

  it("lists the entries with amount and kcal and opens one", () => {
    const handlers = renderSection([ENTRY]);

    expect(screen.getByText("60 g")).toBeOnTheScreen();
    expect(screen.getByText("120 kcal")).toBeOnTheScreen();
    fireEvent.press(screen.getByText("Vollkornbrot"));
    expect(handlers.onOpenEntry).toHaveBeenCalledWith(ENTRY);
    expect(screen.queryByText("Von gestern")).toBeNull();
  });

  it("opens the menu of the meal", () => {
    const handlers = renderSection([ENTRY]);

    fireEvent.press(screen.getByRole("button", { name: "Mehr zu Frühstück" }));
    expect(handlers.onMenu).toHaveBeenCalled();
  });
});
