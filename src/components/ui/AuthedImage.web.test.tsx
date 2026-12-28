import { render, waitFor } from "@testing-library/react-native";
import { Image } from "react-native";
import { appFetch } from "../../api/transport";
import { AuthedImage } from "./AuthedImage.web";

jest.mock("../../api/transport", () => ({ appFetch: jest.fn() }));

const source = { headers: { Authorization: "Bearer token" }, uri: "https://backend.example/api/cover" };

beforeEach(() => {
  jest.mocked(appFetch).mockReset().mockResolvedValue({ blob: () => Promise.resolve({}), ok: true } as Response);
  URL.createObjectURL = jest.fn(() => "blob:cover");
  URL.revokeObjectURL = jest.fn();
});

it("loads a picture with its login token, shows it and releases it again", async () => {
  const view = render(<AuthedImage source={source} />);

  await waitFor(() => expect(view.UNSAFE_getByType(Image).props.source).toEqual({ uri: "blob:cover" }));
  expect(appFetch).toHaveBeenCalledWith(source.uri, { headers: source.headers });

  view.unmount();
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:cover");
});

it("shows a public picture by its address without loading it itself", () => {
  const view = render(<AuthedImage source={{ uri: "https://images.example/cover.jpg" }} />);

  expect(view.UNSAFE_getByType(Image).props.source).toEqual({ uri: "https://images.example/cover.jpg" });
  expect(appFetch).not.toHaveBeenCalled();
});

it("reports a picture that cannot be loaded", async () => {
  jest.spyOn(console, "warn").mockImplementation(() => undefined);
  jest.mocked(appFetch).mockResolvedValue({ ok: false, status: 404 } as Response);
  const onError = jest.fn();

  render(<AuthedImage onError={onError} source={source} />);

  await waitFor(() => expect(onError).toHaveBeenCalled());
});
