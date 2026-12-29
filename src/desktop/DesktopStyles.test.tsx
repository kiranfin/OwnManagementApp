import { render, screen } from "@testing-library/react-native";
import { DesktopStyles } from "./DesktopStyles";

it("lets the marked bar drag the window, but not its buttons or a dialog above it", () => {
  render(<DesktopStyles />);

  const css = JSON.stringify(screen.toJSON());
  expect(css).toContain("[data-window-drag] { app-region: drag;");
  expect(css).toContain('[data-window-drag] :is(button, input, [role=\\"button\\"]), [role=\\"dialog\\"], [role=\\"menu\\"] { app-region: no-drag; }');
});
