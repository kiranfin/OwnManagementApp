import { act, renderHook } from "@testing-library/react-native";
import { clearRememberedState, useRememberedState } from "./useRememberedState";

describe("useRememberedState", () => {
  beforeEach(clearRememberedState);

  it("starts with the initial value", () => {
    const { result } = renderHook(() => useRememberedState("todos.lane", "ALL"));

    expect(result.current[0]).toBe("ALL");
  });

  it("gives the last value back when the screen opens again", () => {
    const first = renderHook(() => useRememberedState("todos.lane", "ALL"));
    act(() => first.result.current[1]("UNI"));
    first.unmount();

    const second = renderHook(() => useRememberedState("todos.lane", "ALL"));

    expect(second.result.current[0]).toBe("UNI");
  });

  it("keeps different keys apart", () => {
    const first = renderHook(() => useRememberedState("uni.tab", "week"));
    act(() => first.result.current[1]("exams"));

    const other = renderHook(() => useRememberedState("steps.range", "day"));

    expect(other.result.current[0]).toBe("day");
  });
});
