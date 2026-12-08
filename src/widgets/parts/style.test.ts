import { cleanStyle } from "./style";

describe("cleanStyle", () => {
  it("drops undefined keys, so the library does not read them as a padding of 0", () => {
    const style = cleanStyle({ padding: 16, paddingHorizontal: undefined, paddingVertical: undefined });
    expect(style).toEqual({ padding: 16 });
    expect("paddingHorizontal" in style).toBe(false);
  });

  it("keeps 0 and other falsy values that are set on purpose", () => {
    expect(cleanStyle({ flex: 0, marginLeft: 0, paddingRight: 0 })).toEqual({ flex: 0, marginLeft: 0, paddingRight: 0 });
  });
});
