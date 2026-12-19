import { FREE_TRIES, isValidPin, LOCK_AFTER_MS, secondsLeft, shouldRelock, waitAfterFailures, waitText } from "./financeLock";

describe("isValidPin", () => {
  it("takes exactly four digits", () => {
    expect(isValidPin("1234")).toBe(true);
    expect(isValidPin("123")).toBe(false);
    expect(isValidPin("12345")).toBe(false);
    expect(isValidPin("12a4")).toBe(false);
  });
});

describe("shouldRelock", () => {
  it("locks after a minute in the background and not before", () => {
    expect(shouldRelock(1000, 1000 + LOCK_AFTER_MS - 1)).toBe(false);
    expect(shouldRelock(1000, 1000 + LOCK_AFTER_MS)).toBe(true);
  });

  it("does nothing when the app was never in the background", () => {
    expect(shouldRelock(null, 99999999)).toBe(false);
  });
});

describe("waitAfterFailures", () => {
  it("is free for the first tries, then 30 seconds, then 2 minutes", () => {
    expect(waitAfterFailures(FREE_TRIES - 1)).toBe(0);
    expect(waitAfterFailures(FREE_TRIES)).toBe(30_000);
    expect(waitAfterFailures(FREE_TRIES + 1)).toBe(120_000);
    expect(waitAfterFailures(FREE_TRIES + 7)).toBe(120_000);
  });
});

describe("waiting texts", () => {
  it("rounds the seconds up and never goes below zero", () => {
    expect(secondsLeft(10_500, 10_000)).toBe(1);
    expect(secondsLeft(9_000, 10_000)).toBe(0);
  });

  it("writes seconds and minutes", () => {
    expect(waitText(1)).toBe("1 Sekunde");
    expect(waitText(30)).toBe("30 Sekunden");
    expect(waitText(105)).toBe("1:45 Minuten");
  });
});
