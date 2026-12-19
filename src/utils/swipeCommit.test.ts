import { swipeDirection } from "./swipeCommit";

describe("swipeDirection", () => {
  it("goes to the next page after a long swipe to the left", () => {
    expect(swipeDirection(-130, -100, 360)).toBe(1);
  });

  it("goes to the page before after a long swipe to the right", () => {
    expect(swipeDirection(130, 100, 360)).toBe(-1);
  });

  it("snaps back after a short slow swipe", () => {
    expect(swipeDirection(-60, -200, 360)).toBe(0);
  });

  it("commits a short quick flick", () => {
    expect(swipeDirection(-40, -900, 360)).toBe(1);
  });

  it("ignores a flick that goes against the drag", () => {
    expect(swipeDirection(-40, 900, 360)).toBe(0);
  });
});
