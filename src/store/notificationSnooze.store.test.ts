import { pruneSnoozes, useNotificationSnoozeStore } from "./notificationSnooze.store";

const NOW = new Date(2026, 11, 10, 12, 0);

describe("notification snooze store", () => {
  beforeEach(() => useNotificationSnoozeStore.setState({ snoozes: {} }));

  it("stores a snooze as an ISO time and clears it again", () => {
    const until = new Date(2026, 11, 10, 13, 0);
    useNotificationSnoozeStore.getState().snooze("todos:t1", until);
    expect(useNotificationSnoozeStore.getState().snoozes).toEqual({ "todos:t1": until.toISOString() });

    useNotificationSnoozeStore.getState().clear("todos:t1");
    expect(useNotificationSnoozeStore.getState().snoozes).toEqual({});
  });

  it("drops past snoozes when pruning", () => {
    const past = new Date(2026, 11, 10, 11, 0).toISOString();
    const ahead = new Date(2026, 11, 10, 13, 0).toISOString();
    expect(pruneSnoozes({ "todos:a": past, "todos:b": ahead }, NOW)).toEqual({ "todos:b": ahead });
  });
});
