import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { Food } from "../../types";
import { ComboScreen } from "./ComboScreen";

const mockCreateCombo = jest.fn().mockResolvedValue({ id: "c1" });
const mockGoBack = jest.fn();

jest.mock("../../hooks/useFoodActions", () => ({ useFoodActions: () => ({ createCombo: mockCreateCombo, removeCombo: jest.fn(), updateCombo: jest.fn() }) }));
jest.mock("../../hooks/useFoodLists", () => ({ useCombos: () => ({ data: [] }) }));
jest.mock("../../navigation/healthRoutes", () => ({ useHealthNavigation: () => ({ goBack: mockGoBack }), useHealthRoute: () => ({ params: undefined }) }));
jest.mock("../../components/layout/Screen", () => ({ Screen: ({ children }: { children: React.ReactNode }) => children }));
jest.mock("../../components/health/FoodPickerSheet", () => ({
  FoodPickerSheet: ({ onPick, visible }: { onPick: (food: unknown) => void; visible: boolean }) => {
    const { Pressable, Text } = jest.requireActual<typeof import("react-native")>("react-native");
    const foods = [
      { id: "f1", name: "Haferflocken", portions: [] },
      { id: "f2", name: "Milch", portions: [] }
    ];
    return visible ? foods.map((food) => <Pressable accessibilityLabel={`Wähle ${food.name}`} key={food.id} onPress={() => onPick(food)}><Text>{food.name}</Text></Pressable>) : null;
  }
}));
jest.mock("../../components/health/FoodAmountSheet", () => ({
  FoodAmountSheet: ({ food, onAdd }: { food: Food | null; onAdd: (food: Food, entry: { amount: number; meal: string }) => void }) => {
    const { Pressable, Text } = jest.requireActual<typeof import("react-native")>("react-native");
    return food ? <Pressable accessibilityLabel="Menge übernehmen" onPress={() => onAdd(food, { amount: 50, meal: "LUNCH" })}><Text>Menge</Text></Pressable> : null;
  }
}));

describe("ComboScreen", () => {
  it("saves the picked ingredients with the name", async () => {
    render(<ComboScreen />);

    for (const name of ["Haferflocken", "Milch"]) {
      fireEvent.press(screen.getByText("Zutat hinzufügen"));
      fireEvent.press(screen.getByLabelText(`Wähle ${name}`));
      fireEvent.press(screen.getByLabelText("Menge übernehmen"));
    }
    fireEvent.changeText(screen.getByPlaceholderText("Standardfrühstück"), "Frühstück");
    fireEvent.press(screen.getByText("Speichern"));

    await waitFor(() => expect(mockCreateCombo).toHaveBeenCalled());
    expect(mockCreateCombo).toHaveBeenCalledWith({
      items: [
        { amount: 50, foodId: "f1" },
        { amount: 50, foodId: "f2" }
      ],
      name: "Frühstück",
      servings: 1
    });
  });
});
