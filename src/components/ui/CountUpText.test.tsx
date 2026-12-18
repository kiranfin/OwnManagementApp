import { act, screen } from "@testing-library/react-native";
import { renderWithProviders } from "../../test/render";
import { CountUpText } from "./CountUpText";

const format = (value: number) => `${Math.round(value)} kcal`;

describe("CountUpText", () => {
  it("shows the first value at once and reaches a new value after counting", () => {
    jest.useFakeTimers();
    const { rerender } = renderWithProviders(<CountUpText format={format} value={100} />);
    expect(screen.getByText("100 kcal")).toBeTruthy();

    rerender(<CountUpText format={format} value={400} />);
    act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(screen.getByText("400 kcal")).toBeTruthy();
    jest.useRealTimers();
  });
});
