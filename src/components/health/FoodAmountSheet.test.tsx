import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { Food } from "../../types";
import { FoodAmountSheet } from "./FoodAmountSheet";

jest.mock("../../hooks/useFoodActions", () => ({ useFoodActions: () => ({ setFavorite: jest.fn() }) }));

const BREAD: Food = {
  barcode: null,
  brand: null,
  carbs: 40,
  fat: 2,
  favorite: false,
  fiber: 6,
  id: "f1",
  kcal: 200,
  name: "Vollkornbrot",
  offCode: null,
  portions: [{ amount: 50, label: "1 Scheibe" }],
  protein: 8,
  salt: 1.2,
  source: "BASIC",
  sugar: 3,
  unit: "G"
};

function renderSheet() {
  const onAdd = jest.fn();
  render(<FoodAmountSheet food={BREAD} meal="DINNER" onAdd={onAdd} onClose={jest.fn()} />);
  return onAdd;
}

describe("FoodAmountSheet", () => {
  it("starts with 100 g and shows the kcal of the amount", () => {
    renderSheet();

    expect(screen.getByLabelText("200 Kilokalorien")).toBeOnTheScreen();
    expect(screen.getByText("Zum Abendessen hinzufügen")).toBeOnTheScreen();
  });

  it("changes the kcal with the grams", () => {
    renderSheet();

    fireEvent.press(screen.getByLabelText("Mehr"));
    expect(screen.getByLabelText("220 Kilokalorien")).toBeOnTheScreen();
  });

  it("sets the grams from a portion chip and adds with the portion", () => {
    const onAdd = renderSheet();

    fireEvent.press(screen.getByRole("button", { name: "1 Scheibe, 50 g" }));
    expect(screen.getByLabelText("100 Kilokalorien")).toBeOnTheScreen();

    fireEvent.press(screen.getByText("Zum Abendessen hinzufügen"));
    expect(onAdd).toHaveBeenCalledWith(BREAD, { amount: 50, meal: "DINNER", portionLabel: "1 Scheibe" });
  });

  it("adds to another meal after switching", () => {
    const onAdd = renderSheet();

    fireEvent.press(screen.getByRole("tab", { name: "Snack" }));
    fireEvent.press(screen.getByText("Zu den Snacks hinzufügen"));
    expect(onAdd).toHaveBeenCalledWith(BREAD, expect.objectContaining({ meal: "SNACK" }));
  });
});
