import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { ApiError } from "../../api/client";
import { lecturesApi } from "../../api/lectures.api";
import { lecturesView } from "../../test/lectureFixtures";
import { renderWithProviders as render } from "../../test/render";
import { LectureConnectForm } from "./LectureConnectForm";

function fillIn() {
  fireEvent.changeText(screen.getByLabelText("Adresse des Study Servers"), " https://study.example.de ");
  fireEvent.changeText(screen.getByLabelText("Leseschlüssel"), "example-read-key");
  fireEvent.press(screen.getByText("Verbinden"));
}

describe("LectureConnectForm", () => {
  afterEach(() => jest.restoreAllMocks());

  it("hides the key and empties it once the connection is saved", async () => {
    const connect = jest.spyOn(lecturesApi, "connect").mockResolvedValue(lecturesView([]));
    const onConnected = jest.fn();
    render(<LectureConnectForm onConnected={onConnected} />);

    expect(screen.getByLabelText("Leseschlüssel").props.secureTextEntry).toBe(true);
    fillIn();

    await waitFor(() => expect(onConnected).toHaveBeenCalled());
    expect(connect).toHaveBeenCalledWith(expect.any(String), { key: "example-read-key", url: "https://study.example.de" });
    expect(screen.getByLabelText("Leseschlüssel").props.value).toBe("");
  });

  it("keeps the refusal under the field", async () => {
    jest.spyOn(lecturesApi, "connect").mockRejectedValue(new ApiError("KiranfinStudy lehnt den Schlüssel ab", 400));
    render(<LectureConnectForm />);

    fillIn();

    await waitFor(() => expect(screen.getByText("KiranfinStudy lehnt den Schlüssel ab")).toBeTruthy());
    expect(screen.getByLabelText("Leseschlüssel").props.value).toBe("example-read-key");
  });
});
