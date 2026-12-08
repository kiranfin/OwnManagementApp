import { ApiError } from "../api/client";
import { isNetworkError, OFFLINE_CHANGE_MESSAGE, userErrorMessage } from "./errors";

describe("errors", () => {
  it("treats status 0 as a missing connection", () => {
    const error = new ApiError("Network request failed (POST http://x)", 0);

    expect(isNetworkError(error)).toBe(true);
    expect(userErrorMessage(error)).toBe(OFFLINE_CHANGE_MESSAGE);
  });

  it("keeps the message of backend refusals", () => {
    const error = new ApiError("Name ist zu lang", 400);

    expect(isNetworkError(error)).toBe(false);
    expect(userErrorMessage(error)).toBe("Name ist zu lang");
  });

  it("does not queue a refusal for a market that is no longer shared (403 and 404)", () => {
    // The Einkauf outbox keeps only network errors. A shared market the user lost access to answers 403 or 404,
    // and replaying such a change forever would block the outbox.
    expect(isNetworkError(new ApiError("Forbidden", 403))).toBe(false);
    expect(isNetworkError(new ApiError("Not Found", 404))).toBe(false);
  });

  it("handles plain errors and unknown values", () => {
    expect(isNetworkError(new Error("boom"))).toBe(false);
    expect(userErrorMessage(new Error("boom"))).toBe("boom");
    expect(userErrorMessage("boom")).toBe("Fehler");
  });
});
