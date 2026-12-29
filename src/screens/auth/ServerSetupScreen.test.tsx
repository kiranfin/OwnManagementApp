import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import * as serverCheck from "../../api/serverCheck";
import * as connect from "../../store/connectServer";
import { renderWithProviders as render } from "../../test/render";
import { ServerSetupScreen } from "./ServerSetupScreen";

function submit(address: string) {
  fireEvent.changeText(screen.getByLabelText("Adresse"), address);
  fireEvent.press(screen.getByText("Verbinden"));
}

describe("ServerSetupScreen", () => {
  afterEach(() => jest.restoreAllMocks());

  it("connects to the api of a reachable server", async () => {
    jest.spyOn(serverCheck, "isBackendAt").mockResolvedValue(true);
    const connectServer = jest.spyOn(connect, "connectServer").mockResolvedValue(undefined);
    render(<ServerSetupScreen />);

    submit("om.example.com");

    await waitFor(() => expect(connectServer).toHaveBeenCalledWith("https://om.example.com/api"));
  });

  it("stays and says why when nothing answers there", async () => {
    jest.spyOn(serverCheck, "isBackendAt").mockResolvedValue(false);
    const connectServer = jest.spyOn(connect, "connectServer").mockResolvedValue(undefined);
    render(<ServerSetupScreen />);

    submit("om.example.com");

    expect(await screen.findByText("Unter dieser Adresse antwortet kein OwnManagement Server")).toBeOnTheScreen();
    expect(connectServer).not.toHaveBeenCalled();
  });
});
