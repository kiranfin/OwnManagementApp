import { invoke } from "@tauri-apps/api/core";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { scheduleNotificationAsync, setNotificationCategoryAsync, useLastNotificationResponse } from "./notifications";

jest.mock("./desktop", () => ({ isDesktop: true }));
jest.mock("@tauri-apps/api/core", () => ({ invoke: jest.fn() }));
jest.mock("@tauri-apps/api/event", () => ({ listen: jest.fn().mockResolvedValue(() => undefined) }));

const invokeMock = jest.mocked(invoke);
const date = new Date("2027-01-04T09:00:00.000Z");

beforeEach(() => invokeMock.mockReset());

it("hands a reminder to Rust with the buttons of its category", async () => {
  await setNotificationCategoryAsync("todo", [
    { buttonTitle: "Erledigt", identifier: "done", options: { opensAppToForeground: false } },
    { buttonTitle: "Öffnen", identifier: "open" }
  ]);

  await scheduleNotificationAsync({ content: { categoryIdentifier: "todo", title: "Müll" }, identifier: "todo-1", trigger: { date, type: "date" } as never });

  expect(invokeMock).toHaveBeenCalledWith("reminder_schedule", {
    reminder: expect.objectContaining({
      at: date.getTime(),
      body: "",
      buttons: [
        { foreground: false, id: "done", label: "Erledigt" },
        { foreground: true, id: "open", label: "Öffnen" }
      ],
      identifier: "todo-1",
      title: "Müll"
    })
  });
});

it("reads a press and tells two presses of the same reminder apart", async () => {
  const request = { content: { data: {} }, identifier: "todo-1" };
  invokeMock.mockResolvedValueOnce({ actionIdentifier: "done", delivery: 5, request }).mockResolvedValue(null);

  const { result } = renderHook(() => useLastNotificationResponse());

  await act(async () => undefined);
  await waitFor(() => expect(result.current?.notification.request.identifier).toBe("todo-1#5"));
  expect(result.current?.actionIdentifier).toBe("done");
});
