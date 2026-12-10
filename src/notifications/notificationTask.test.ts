import { NotificationActionResponse } from "./notificationActionHandler";
import { parseTaskResponse } from "./notificationTask";

jest.mock("expo-notifications", () => ({}));
jest.mock("../widgets/cache", () => ({ ensureCacheRestored: jest.fn() }));
jest.mock("../widgets/session", () => ({ loadWidgetSession: jest.fn() }));
jest.mock("./notificationActionHandler", () => ({ handleNotificationAction: jest.fn() }));

function response(content: Record<string, unknown>) {
  return { actionIdentifier: "reminder-done", notification: { date: 0, request: { content, identifier: "n1" } } } as unknown as NotificationActionResponse;
}

describe("parseTaskResponse", () => {
  it("turns the raw data string of the native side into data, which the background task would otherwise not have", () => {
    const parsed = parseTaskResponse(response({ categoryIdentifier: "household-reminder", dataString: JSON.stringify({ dueAt: "2026-12-10T13:00:00.000Z", itemId: "h1" }) }));
    expect(parsed.notification.request.content.data).toEqual({ dueAt: "2026-12-10T13:00:00.000Z", itemId: "h1" });
    expect(parsed.notification.request.content.categoryIdentifier).toBe("household-reminder");
  });

  it("leaves a response that already has data alone", () => {
    const original = response({ data: { itemId: "t1" } });
    expect(parseTaskResponse(original)).toBe(original);
  });

  it("gives empty data when there is none", () => {
    expect(parseTaskResponse(response({})).notification.request.content.data).toEqual({});
  });
});
