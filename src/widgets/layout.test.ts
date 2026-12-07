import { fitRows, WIDGET_SIZES_DP, WIDGET_SIZE_ORDER, widgetSize } from "./layout";

describe("widgetSize", () => {
  it("maps the canvas sizes to their own class", () => {
    for (const size of WIDGET_SIZE_ORDER) {
      const { height, width } = WIDGET_SIZES_DP[size];
      expect(widgetSize(width, height)).toBe(size);
    }
  });

  it("switches columns at 250dp and rows at 130dp and 260dp", () => {
    expect(widgetSize(249, 92)).toBe("2x1");
    expect(widgetSize(250, 92)).toBe("4x1");
    expect(widgetSize(180, 129)).toBe("2x1");
    expect(widgetSize(180, 130)).toBe("2x2");
    expect(widgetSize(372, 259)).toBe("4x2");
    expect(widgetSize(372, 260)).toBe("4x4");
  });

  it("uses the 2x2 layout for a tall narrow widget and the 4x4 layout for 4x3", () => {
    expect(widgetSize(180, 400)).toBe("2x2");
    expect(widgetSize(372, 300)).toBe("4x4");
  });
});

describe("fitRows", () => {
  it("counts whole rows only", () => {
    expect(fitRows(100, 28)).toBe(3);
    expect(fitRows(27, 28)).toBe(0);
  });

  it("never goes below zero or above the maximum", () => {
    expect(fitRows(-10, 28)).toBe(0);
    expect(fitRows(1000, 28, 5)).toBe(5);
  });
});
