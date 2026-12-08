import { AppState, InteractionManager } from "react-native";
import { runWhenInFront } from "./useLinkAction";

let appState = "active";
let onChange: ((state: string) => void) | null = null;
const remove = jest.fn();
const cancel = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  appState = "active";
  onChange = null;
  Object.defineProperty(AppState, "currentState", { configurable: true, get: () => appState });
  jest.spyOn(AppState, "addEventListener").mockImplementation((_type, listener) => {
    onChange = listener as (state: string) => void;
    return { remove } as never;
  });
  jest.spyOn(InteractionManager, "runAfterInteractions").mockImplementation((task) => {
    (task as () => void)();
    return { cancel } as never;
  });
});
afterEach(() => jest.restoreAllMocks());

describe("runWhenInFront", () => {
  it("runs at once after the transition when the app is already in front", () => {
    const action = jest.fn();
    runWhenInFront(action);
    expect(action).toHaveBeenCalledTimes(1);
  });

  it("waits until the app comes to the front, a sheet opened before would be dropped", () => {
    appState = "background";
    const action = jest.fn();
    runWhenInFront(action);
    expect(action).not.toHaveBeenCalled();

    onChange?.("active");
    onChange?.("active");
    expect(action).toHaveBeenCalledTimes(1);
  });

  it("stops listening when cancelled", () => {
    appState = "background";
    const stop = runWhenInFront(jest.fn());
    stop();
    expect(remove).toHaveBeenCalled();
  });
});
