import { QueryClient } from "@tanstack/react-query";
import * as alertStore from "../store/alert.store";
import { UNDO_WINDOW_MS, useUndoableDeletionStore } from "../store/undoableDeletion.store";
import { deleteWithUndo } from "./deleteWithUndo";

const KEY = ["things"];

function setup(request: () => Promise<unknown>) {
  const queryClient = new QueryClient();
  queryClient.setQueryData(KEY, [{ id: "a" }, { id: "b" }]);
  const onSettled = jest.fn();
  const run = () =>
    deleteWithUndo<{ id: string }[]>({
      change: (list) => list.filter((item) => item.id !== "a"),
      errorTitle: "Konnte nicht gelöscht werden",
      filters: { queryKey: KEY },
      onSettled,
      queryClient,
      request,
      text: "Gelöscht"
    });
  return { onSettled, queryClient, run };
}

describe("deleteWithUndo", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(alertStore, "showAlert").mockImplementation(() => undefined);
    useUndoableDeletionStore.setState({ pending: null });
  });

  afterEach(() => jest.useRealTimers());

  it("hides the entry at once and waits with the request", async () => {
    const request = jest.fn().mockResolvedValue(undefined);
    const { queryClient, run } = setup(request);

    await run();

    expect(queryClient.getQueryData(KEY)).toEqual([{ id: "b" }]);
    expect(request).not.toHaveBeenCalled();
  });

  it("sends the request after the undo time", async () => {
    const request = jest.fn().mockResolvedValue(undefined);
    const { onSettled, run } = setup(request);

    await run();
    await jest.advanceTimersByTimeAsync(UNDO_WINDOW_MS + 10);

    expect(request).toHaveBeenCalledTimes(1);
    expect(onSettled).toHaveBeenCalled();
  });

  it("brings the entry back on undo and never sends the request", async () => {
    const request = jest.fn().mockResolvedValue(undefined);
    const { queryClient, run } = setup(request);

    await run();
    useUndoableDeletionStore.getState().undo();
    await jest.advanceTimersByTimeAsync(UNDO_WINDOW_MS + 10);

    expect(queryClient.getQueryData(KEY)).toEqual([{ id: "a" }, { id: "b" }]);
    expect(request).not.toHaveBeenCalled();
  });

  it("puts the entry back and alerts when the request fails", async () => {
    const { queryClient, run } = setup(jest.fn().mockRejectedValue(new Error("Netzwerk")));

    await run();
    await jest.advanceTimersByTimeAsync(UNDO_WINDOW_MS + 10);

    expect(queryClient.getQueryData(KEY)).toEqual([{ id: "a" }, { id: "b" }]);
    expect(alertStore.showAlert).toHaveBeenCalledWith("Konnte nicht gelöscht werden", expect.any(String));
  });
});
