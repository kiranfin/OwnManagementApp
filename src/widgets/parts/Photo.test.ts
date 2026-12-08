import { coverSize } from "./Photo";

describe("coverSize", () => {
  it("loads a wide photo for a square box wider than the box, so it is cropped and not squashed", () => {
    expect(coverSize({ height: 64, width: 64 }, 4 / 3)).toEqual({ height: 64, width: 85 });
  });

  it("loads a photo for a wide box taller than the box", () => {
    expect(coverSize({ height: 86, width: 170 }, 4 / 3)).toEqual({ height: 128, width: 170 });
  });

  it("keeps the box when the photo has its ratio", () => {
    expect(coverSize({ height: 60, width: 80 }, 4 / 3)).toEqual({ height: 60, width: 80 });
  });
});
