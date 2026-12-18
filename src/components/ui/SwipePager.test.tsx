import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { SwipePager } from "./SwipePager";

jest.mock("../../hooks/useReducedMotion", () => ({ useReducedMotion: () => true }));

const renderPage = (offset: number) => <Text>{`Seite ${offset}`}</Text>;

describe("SwipePager", () => {
  it("shows only the current page until it knows its width", () => {
    render(<SwipePager onShift={jest.fn()} pageKey="2026-12" renderPage={renderPage} />);

    expect(screen.getByText("Seite 0")).toBeTruthy();
    expect(screen.queryByText("Seite -1")).toBeNull();
    expect(screen.queryByText("Seite 1")).toBeNull();
  });

  it("puts the neighbours beside the current page once it is measured", () => {
    render(<SwipePager onShift={jest.fn()} pageKey="2026-12" renderPage={renderPage} />);

    fireEvent(screen.getByText("Seite 0"), "layout", { nativeEvent: { layout: { height: 300, width: 360, x: 0, y: 0 } } });

    expect(screen.getByText("Seite -1")).toBeTruthy();
    expect(screen.getByText("Seite 0")).toBeTruthy();
    expect(screen.getByText("Seite 1")).toBeTruthy();
  });
});
