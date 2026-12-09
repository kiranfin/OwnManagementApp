import type { JSX } from "react";
import { fingerprint } from "../paint";
import { Clock } from "./Clock";

type NativeNode = { __name__?: string; convertProps: (props: object) => Record<string, unknown> } & ((props: object) => JSX.Element);

/** The props the native side gets: unwraps components down to the native node, as the library's tree builder does. */
function nativeProps(element: JSX.Element) {
  let node = element;
  while (!(node.type as NativeNode).__name__) node = (node.type as NativeNode)(node.props as object);
  const type = node.type as NativeNode;
  return { name: type.__name__, props: type.convertProps(node.props as object) };
}

describe("Clock", () => {
  it("becomes a native ClockWidget with a 24 hour pattern, so the launcher draws the live time", () => {
    const { name, props } = nativeProps(<Clock color="#112233" size={30} />);

    expect(name).toBe("ClockWidget");
    expect(props).toMatchObject({ color: "#112233", fontFamily: "Figtree_700Bold", fontSize: 30, format: "HH:mm" });
  });

  // Regression: the clock carried the current time, so the widget counted as changed every minute and flickered on every redraw.
  it("draws the same content in every minute, so an unchanged widget is not repainted", () => {
    const size = { height: 92, width: 372 };
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 11, 9, 8, 5));
    const before = fingerprint(<Clock color="#112233" size={30} />, size);
    jest.setSystemTime(new Date(2026, 11, 9, 8, 6));
    const after = fingerprint(<Clock color="#112233" size={30} />, size);
    jest.useRealTimers();

    expect(after).toBe(before);
    expect(nativeProps(<Clock color="#112233" size={30} />).props.text).toBe("00:00");
  });
});
