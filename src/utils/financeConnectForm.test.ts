import { connectFormErrors, connectFormReady } from "./financeConnectForm";

const form = { bankUrl: "https://fints.example.org/fints", blz: "60050101", loginName: "login", pin: "12345" };

describe("connect form", () => {
  it("is ready with everything filled in", () => {
    expect(connectFormReady(form)).toBe(true);
  });

  it("is not ready while a field is empty, and shows no error for it yet", () => {
    expect(connectFormReady({ ...form, pin: "" })).toBe(false);
    expect(connectFormErrors({ ...form, pin: "" })).toEqual({});
  });

  it("wants 8 digits for the bank code and https for the address", () => {
    expect(connectFormErrors({ ...form, blz: "6005" }).blz).toBe("Die Bankleitzahl hat 8 Ziffern");
    expect(connectFormErrors({ ...form, bankUrl: "http://plain.example.org" }).bankUrl).toBe("Die Adresse muss mit https beginnen");
    expect(connectFormReady({ ...form, blz: "6005" })).toBe(false);
  });
});
