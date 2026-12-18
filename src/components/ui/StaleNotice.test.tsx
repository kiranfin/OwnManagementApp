import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders } from "../../test/render";
import { StaleNotice } from "./StaleNotice";

const UPDATED_AT = new Date(2026, 11, 18, 14, 2).getTime();

const query = (overrides: Partial<Parameters<typeof StaleNotice>[0]["query"]> = {}) => ({
  dataUpdatedAt: UPDATED_AT,
  isError: true,
  isFetching: false,
  refetch: jest.fn(),
  ...overrides
});

describe("StaleNotice", () => {
  it("names the time of the data and offers a retry when the refresh failed", () => {
    const failed = query();
    renderWithProviders(<StaleNotice query={failed} />);

    expect(screen.getByText("Stand von 14:02, nicht aktualisiert")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "Erneut versuchen" }));
    expect(failed.refetch).toHaveBeenCalledTimes(1);
  });

  it("renders nothing while the data is fine", () => {
    renderWithProviders(<StaleNotice query={query({ isError: false })} />);
    expect(screen.queryByText(/nicht aktualisiert/)).toBeNull();
  });

  it("renders nothing without any data", () => {
    renderWithProviders(<StaleNotice query={query({ dataUpdatedAt: 0 })} />);
    expect(screen.queryByText(/nicht aktualisiert/)).toBeNull();
  });
});
