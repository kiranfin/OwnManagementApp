import { ApiError } from "../api/client";
import { cocErrorMessage } from "./cocErrors";

describe("cocErrorMessage", () => {
  it("translates the codes of the backend", () => {
    expect(cocErrorMessage(new ApiError("english", 403, "privateWarLog"))).toBe("Kriegslog ist privat");
    expect(cocErrorMessage(new ApiError("english", 404, "notFound"))).toBe("Dazu gibt es keinen Eintrag in Clash of Clans.");
  });

  it("keeps the message for the missing build key and for unknown errors", () => {
    expect(cocErrorMessage(new ApiError("CoC Zugang fehlt im Build", 401, "missingKey"))).toBe("CoC Zugang fehlt im Build");
    expect(cocErrorMessage(new ApiError("Timeout", 0))).toBe("Timeout");
    expect(cocErrorMessage("x")).toBe("Fehler");
  });
});
