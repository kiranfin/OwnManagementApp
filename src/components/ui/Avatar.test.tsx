import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useAuthStore } from "../../store/auth.store";
import { Avatar } from "./Avatar";

const ANNA = { avatarUrl: "/users/anna/avatar?v=1", displayName: "Anna Beispiel", id: "anna" };

describe("Avatar", () => {
  beforeEach(() => {
    useAuthStore.setState({ accessToken: "token", avatarPreviewUri: null, user: null });
  });

  it("shows the initials without a picture", () => {
    render(<Avatar person={{ ...ANNA, avatarUrl: null }} size={32} />);

    expect(screen.getByText("AB")).toBeTruthy();
  });

  it("shows the picture instead of the initials", () => {
    render(<Avatar person={ANNA} size={32} />);

    expect(screen.queryByText("AB")).toBeNull();
  });

  it("falls back to the initials when the picture cannot be loaded", () => {
    const { UNSAFE_getByType } = render(<Avatar person={ANNA} size={32} />);
    const { Image } = jest.requireActual("react-native");

    act(() => fireEvent(UNSAFE_getByType(Image), "error"));

    expect(screen.getByText("AB")).toBeTruthy();
  });
});
