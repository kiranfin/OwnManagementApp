import { ApiError } from "../api/client";
import { shouldRetryQuery } from "./retryPolicy";

describe("shouldRetryQuery", () => {
  it("retries a server error and a lost connection once", () => {
    expect(shouldRetryQuery(0, new ApiError("Bad gateway", 502))).toBe(true);
    expect(shouldRetryQuery(0, new ApiError("Network request failed (GET /x)", 0))).toBe(true);
    expect(shouldRetryQuery(1, new ApiError("Bad gateway", 502))).toBe(false);
  });

  it("does not retry an answer in the 4xx range", () => {
    expect(shouldRetryQuery(0, new ApiError("Nicht gefunden", 404))).toBe(false);
    expect(shouldRetryQuery(0, new ApiError("Unauthorized", 401))).toBe(false);
  });

  it("does not retry a timeout, it already cost the whole wait", () => {
    expect(shouldRetryQuery(0, new ApiError("Timeout after 10s (GET /x)", 0))).toBe(false);
  });

  it("retries an error that is not from the backend", () => {
    expect(shouldRetryQuery(0, new Error("boom"))).toBe(true);
  });
});
