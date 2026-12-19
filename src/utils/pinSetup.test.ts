import { erasePinDigit, initialPinSetup, PinSetupState, pressPinDigit } from "./pinSetup";

const type = (state: PinSetupState, digits: string) => [...digits].reduce(pressPinDigit, state);

describe("PIN setup", () => {
  it("moves to the repetition after four digits", () => {
    const state = type(initialPinSetup, "1234");

    expect(state).toMatchObject({ first: "1234", step: 2, value: "" });
  });

  it("is done when the repetition matches", () => {
    expect(type(initialPinSetup, "12341234")).toMatchObject({ done: true, mismatch: false });
  });

  it("reports a mismatch and starts the round again with the next key", () => {
    const wrong = type(initialPinSetup, "12344321");

    expect(wrong).toMatchObject({ done: false, mismatch: true, step: 2, value: "4321" });
    expect(pressPinDigit(wrong, "7")).toMatchObject({ mismatch: false, step: 2, value: "7" });
  });

  it("deletes the last digit, and the whole wrong repetition", () => {
    expect(erasePinDigit(type(initialPinSetup, "12")).value).toBe("1");
    expect(erasePinDigit(type(initialPinSetup, "12344321")).value).toBe("");
  });

  it("ignores keys once it is done", () => {
    const done = type(initialPinSetup, "12341234");

    expect(pressPinDigit(done, "5")).toBe(done);
    expect(erasePinDigit(done)).toBe(done);
  });
});
