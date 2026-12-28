import { defaultHomeWidgetOrder, moveHomeWidget, normalizeHomeWidgetOrder } from "./homeLayout";

describe("normalizeHomeWidgetOrder", () => {
  it("keeps the order of known ids from an older layout and drops the widgets that moved out of the list", () => {
    const old = ["weather", "news", "transit", "todos", "household", "news", "notes"];
    expect(normalizeHomeWidgetOrder(old)).toEqual(["news", "household", "uni", "lectures", "notes", "canteen", "health", "steps", "sleep", "brushing", "watchlist", "server", "coc", "tischtennis"]);
  });

  it("adds Clash of Clans and Tischtennis at the end for users with a saved layout", () => {
    const saved = ["household", "canteen", "health", "news", "watchlist", "server", "notes"];
    expect(normalizeHomeWidgetOrder(saved).slice(-2)).toEqual(["coc", "tischtennis"]);
  });

  it("puts Schritte right after Health in a saved layout", () => {
    const saved = ["news", "health", "household", "canteen", "watchlist", "server", "notes", "coc", "tischtennis"];
    expect(normalizeHomeWidgetOrder(saved).slice(0, 3)).toEqual(["news", "health", "steps"]);
  });

  it("puts Schlaf right after Schritte in a saved layout", () => {
    const saved = ["news", "health", "steps", "household", "canteen", "watchlist", "server", "notes", "coc", "tischtennis"];
    expect(normalizeHomeWidgetOrder(saved).slice(0, 4)).toEqual(["news", "health", "steps", "sleep"]);
  });

  it("puts Zähne right after Schlaf in a saved layout", () => {
    const saved = ["news", "health", "steps", "sleep", "household", "canteen", "watchlist", "server", "notes", "coc", "tischtennis"];
    expect(normalizeHomeWidgetOrder(saved).slice(3, 5)).toEqual(["sleep", "brushing"]);
  });

  it("puts Uni right after Haushalt in a saved layout", () => {
    const saved = ["news", "household", "canteen", "health", "steps", "watchlist", "server", "notes", "coc", "tischtennis"];
    expect(normalizeHomeWidgetOrder(saved).slice(0, 3)).toEqual(["news", "household", "uni"]);
  });

  it("puts Vorlesungen right after Uni in a saved layout", () => {
    const saved = ["news", "uni", "household", "canteen", "health", "steps", "sleep", "watchlist", "server", "notes", "coc", "tischtennis"];
    expect(normalizeHomeWidgetOrder(saved).slice(0, 4)).toEqual(["news", "uni", "lectures", "household"]);
  });

  it("falls back to the default order for anything that is not a list", () => {
    expect(normalizeHomeWidgetOrder(undefined)).toEqual(defaultHomeWidgetOrder);
  });
});

describe("moveHomeWidget", () => {
  it("swaps with the neighbour", () => {
    expect(moveHomeWidget(defaultHomeWidgetOrder, "canteen", -1).slice(0, 4)).toEqual(["household", "uni", "canteen", "lectures"]);
  });

  it("skips widgets that are not visible", () => {
    const visible = defaultHomeWidgetOrder.filter((id) => id !== "server");
    const moved = moveHomeWidget(defaultHomeWidgetOrder, "watchlist", 1, visible);
    expect(moved.slice(9)).toEqual(["notes", "server", "watchlist", "coc", "tischtennis"]);
  });

  it("does nothing at the edge", () => {
    expect(moveHomeWidget(defaultHomeWidgetOrder, "household", -1)).toEqual(defaultHomeWidgetOrder);
  });
});
