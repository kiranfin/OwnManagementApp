import type { JSX } from "react";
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
    const { name, props } = nativeProps(<Clock color="#112233" now={new Date(2026, 11, 9, 8, 5)} size={30} />);

    expect(name).toBe("ClockWidget");
    expect(props).toMatchObject({ color: "#112233", fontFamily: "Figtree_700Bold", fontSize: 30, format: "HH:mm", text: "08:05" });
  });
});
