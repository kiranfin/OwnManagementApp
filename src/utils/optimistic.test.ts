import { QueryClient } from "@tanstack/react-query";
import * as alertStore from "../store/alert.store";
import { ApiError } from "../api/client";
import { optimisticChange } from "./optimistic";

const filters = { queryKey: ["list"] };

describe("optimisticChange", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient();
    jest.spyOn(alertStore, "showAlert").mockImplementation(() => undefined);
  });

  it("changes the cache before the request answers and returns the answer", async () => {
    queryClient.setQueryData(["list", "a"], [1, 2]);
    let seenDuringRequest: number[] | undefined;

    const answer = await optimisticChange<number[], string>(
      queryClient,
      filters,
      (list) => [...list, 3],
      async () => {
        seenDuringRequest = queryClient.getQueryData(["list", "a"]);
        return "saved";
      },
      "Fehler"
    );

    expect(seenDuringRequest).toEqual([1, 2, 3]);
    expect(answer).toBe("saved");
    expect(queryClient.getQueryData(["list", "a"])).toEqual([1, 2, 3]);
    expect(alertStore.showAlert).not.toHaveBeenCalled();
  });

  it("puts every matching query back and alerts when the request fails", async () => {
    queryClient.setQueryData(["list", "a"], [1]);
    queryClient.setQueryData(["list", "b"], [2]);
    queryClient.setQueryData(["other"], [9]);

    const answer = await optimisticChange<number[], void>(
      queryClient,
      filters,
      (list) => [...list, 0],
      () => Promise.reject(new ApiError("Timeout after 10s", 0)),
      "Konnte nicht gespeichert werden"
    );

    expect(answer).toBeNull();
    expect(queryClient.getQueryData(["list", "a"])).toEqual([1]);
    expect(queryClient.getQueryData(["list", "b"])).toEqual([2]);
    expect(queryClient.getQueryData(["other"])).toEqual([9]);
    expect(alertStore.showAlert).toHaveBeenCalledWith("Konnte nicht gespeichert werden", "Keine Verbindung. Die Änderung wurde nicht gespeichert.");
  });

  it("leaves queries without data alone", async () => {
    await optimisticChange<number[], void>(queryClient, filters, (list) => [...list, 1], async () => undefined, "Fehler");
    expect(queryClient.getQueryData(["list"])).toBeUndefined();
  });
});
