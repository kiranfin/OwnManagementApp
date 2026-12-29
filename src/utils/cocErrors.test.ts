import { ApiError } from "../api/client";
import { cocErrorMessage } from "./cocErrors";

describe("cocErrorMessage", () => {
  it("translates the codes of the backend", () => {
    expect(cocErrorMessage(new ApiError("english", 403, "privateWarLog"))).toBe("Kriegslog ist privat");
    expect(cocErrorMessage(new ApiError("english", 404, "notFound"))).toBe("Dazu gibt es keinen Eintrag in Clash of Clans.");
  });

  it("keeps the message of the backend for other codes and unknown errors", () => {
    expect(cocErrorMessage(new ApiError("Clash of Clans ist auf dem Server nicht eingerichtet", 503, "notConfigured"))).toBe("Clash of Clans ist auf dem Server nicht eingerichtet");
    expect(cocErrorMessage(new ApiError("Timeout", 0))).toBe("Timeout");
    expect(cocErrorMessage("x")).toBe("Fehler");
  });
});
