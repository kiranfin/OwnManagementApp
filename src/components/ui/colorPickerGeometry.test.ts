import { hueAt, pickerLayout, polar, squareAt, zoneAt } from "./colorPickerGeometry";

const layout = pickerLayout(280, 44);

describe("hueAt", () => {
  it("measures clockwise from the top", () => {
    const { center } = layout;
    expect(hueAt(layout, center, 0)).toBe(0);
    expect(hueAt(layout, layout.size, center)).toBe(90);
    expect(hueAt(layout, center, layout.size)).toBe(180);
    expect(hueAt(layout, 0, center)).toBe(270);
  });

  it("is the inverse of polar", () => {
    for (const hue of [0, 31, 120, 245, 359]) {
      const point = polar(layout.center, layout.ringRadius, hue);
      expect(hueAt(layout, point.x, point.y)).toBe(hue);
    }
  });
});

describe("zoneAt", () => {
  it("finds the ring, the square and the gap between", () => {
    expect(zoneAt(layout, layout.center, layout.thickness / 2)).toBe("ring");
    expect(zoneAt(layout, layout.center, layout.center)).toBe("square");
    expect(zoneAt(layout, layout.center + layout.innerRadius - 4, layout.center)).toBeNull();
  });

  it("ignores touches outside the ring", () => {
    expect(zoneAt(layout, 0, 0)).toBeNull();
  });
});

describe("squareAt", () => {
  it("maps corners to saturation and value", () => {
    expect(squareAt(layout, layout.squareLeft, layout.squareTop)).toEqual({ saturation: 0, value: 1 });
    const far = squareAt(layout, layout.squareLeft + layout.squareSide, layout.squareTop + layout.squareSide);
    expect(far.saturation).toBeCloseTo(1);
    expect(far.value).toBeCloseTo(0);
  });

  it("clamps points outside the square", () => {
    expect(squareAt(layout, -50, 500)).toEqual({ saturation: 0, value: 0 });
  });

  it("keeps the square inside the ring", () => {
    const corner = Math.hypot(layout.squareSide / 2, layout.squareSide / 2);
    expect(corner).toBeLessThan(layout.innerRadius);
  });
});
