import { hideToast, showToast, useToastStore } from "./toast.store";

describe("toast store", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    hideToast();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows a toast and hides it after the default time", () => {
    showToast({ text: "Gespeichert" });
    expect(useToastStore.getState().toast?.text).toBe("Gespeichert");

    jest.advanceTimersByTime(4999);
    expect(useToastStore.getState().toast).not.toBeNull();
    jest.advanceTimersByTime(1);
    expect(useToastStore.getState().toast).toBeNull();
  });

  it("replaces the toast, gives it a new id and restarts the timer", () => {
    showToast({ text: "Erster" });
    const firstId = useToastStore.getState().toast?.id;
    jest.advanceTimersByTime(4000);

    showToast({ text: "Zweiter" });
    const second = useToastStore.getState().toast;
    expect(second?.text).toBe("Zweiter");
    expect(second?.id).toBeGreaterThan(firstId ?? 0);

    jest.advanceTimersByTime(4000);
    expect(useToastStore.getState().toast).not.toBeNull();
    jest.advanceTimersByTime(1000);
    expect(useToastStore.getState().toast).toBeNull();
  });

  it("uses a custom duration and keeps the action", () => {
    const onAction = jest.fn();
    showToast({ actionLabel: "Rückgängig", durationMs: 1000, onAction, text: "Gelöscht" });

    expect(useToastStore.getState().toast?.actionLabel).toBe("Rückgängig");
    useToastStore.getState().toast?.onAction?.();
    expect(onAction).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(1000);
    expect(useToastStore.getState().toast).toBeNull();
  });

  it("fills in the default duration, so the host can draw the undo countdown", () => {
    showToast({ text: "Gespeichert", tone: "success" });

    expect(useToastStore.getState().toast).toMatchObject({ durationMs: 5000, tone: "success" });
  });

  it("counts open sheets and hands out their levels", () => {
    const first = useToastStore.getState().openSheet();
    const second = useToastStore.getState().openSheet();
    expect([first, second]).toEqual([1, 2]);

    useToastStore.getState().closeSheet();
    useToastStore.getState().closeSheet();
    useToastStore.getState().closeSheet();
    expect(useToastStore.getState().sheetDepth).toBe(0);
  });
});
