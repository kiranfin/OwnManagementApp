import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";
import { ReactNode } from "react";
import { lecturesApi } from "../api/lectures.api";
import { lecturesView } from "../test/lectureFixtures";
import { createTestQueryClient } from "../test/render";
import { LecturesView } from "../types";
import { useLecturesRefresh } from "./useLecturesSync";

async function refresh(view: LecturesView) {
  const sync = jest.spyOn(lecturesApi, "sync").mockResolvedValue(view);
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(["lectures", "view", undefined], view);
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  const { result } = renderHook(() => useLecturesRefresh(), { wrapper });

  await act(async () => result.current());
  return sync;
}

describe("useLecturesRefresh", () => {
  afterEach(() => jest.restoreAllMocks());

  it("asks Study for news while connected", async () => {
    expect(await refresh(lecturesView([]))).toHaveBeenCalledTimes(1);
  });

  it("asks nothing without a connection", async () => {
    expect(await refresh({ ...lecturesView([]), connection: null })).not.toHaveBeenCalled();
  });
});
