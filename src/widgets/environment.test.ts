import * as SecureStore from "expo-secure-store";
import { useThemeStore } from "../store/theme.store";
import { loadWidgetColors } from "./environment";

jest.mock("./session", () => ({ loadWidgetSession: jest.fn().mockResolvedValue(null) }));

const getItem = SecureStore.getItemAsync as jest.Mock;
const savedTheme = JSON.stringify({ state: { accent: { type: "preset", id: "tinte" }, mode: "light" }, version: 3 });

describe("loadWidgetColors", () => {
  beforeEach(() => {
    getItem.mockClear();
    getItem.mockResolvedValue(savedTheme);
  });

  it("keeps the accent object of a store that is already loaded", async () => {
    await useThemeStore.persist.rehydrate();
    const accent = useThemeStore.getState().accent;

    await loadWidgetColors();
    await loadWidgetColors();

    // A new object here made WidgetSync redraw every widget again and again, which loaded the colors again.
    expect(useThemeStore.getState().accent).toBe(accent);
    expect(getItem).toHaveBeenCalledTimes(1);
  });

  it("reads the theme from the device while nothing is loaded yet", async () => {
    jest.spyOn(useThemeStore.persist, "hasHydrated").mockReturnValueOnce(false);

    await loadWidgetColors();

    expect(getItem).toHaveBeenCalledTimes(1);
  });
});
