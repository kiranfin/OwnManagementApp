import { defaultHomeWidgetOrder, moveHomeWidget, normalizeHomeWidgetOrder } from "./homeLayout";

describe("normalizeHomeWidgetOrder", () => {
  it("keeps the order of known ids from an older layout and drops the widgets that moved out of the list", () => {
    const old = ["weather", "news", "transit", "todos", "household", "news", "notes"];
    expect(normalizeHomeWidgetOrder(old)).toEqual(["news", "household", "uni", "notes", "canteen", "health", "steps", "watchlist", "server", "finance", "coc", "tischtennis"]);
  });

  it("adds Clash of Clans and Tischtennis at the end for users with a saved layout", () => {
    const saved = ["household", "canteen", "health", "news", "watchlist", "server", "notes"];
    expect(normalizeHomeWidgetOrder(saved).slice(-2)).toEqual(["coc", "tischtennis"]);
  });

  it("puts Schritte right after Health in a saved layout", () => {
    const saved = ["news", "health", "household", "canteen", "watchlist", "server", "notes", "coc", "tischtennis"];
    expect(normalizeHomeWidgetOrder(saved).slice(0, 3)).toEqual(["news", "health", "steps"]);
  });

  it("puts Uni right after Haushalt in a saved layout", () => {
    const saved = ["news", "household", "canteen", "health", "steps", "watchlist", "server", "notes", "coc", "tischtennis"];
    expect(normalizeHomeWidgetOrder(saved).slice(0, 3)).toEqual(["news", "household", "uni"]);
  });

  it("puts Finanzen right after Server in a saved layout", () => {
    const saved = ["news", "household", "server", "notes", "coc", "tischtennis"];
    expect(normalizeHomeWidgetOrder(saved).slice(0, 4)).toEqual(["news", "household", "uni", "server"]);
    expect(normalizeHomeWidgetOrder(saved)[normalizeHomeWidgetOrder(saved).indexOf("server") + 1]).toBe("finance");
  });

  it("falls back to the default order for anything that is not a list", () => {
    expect(normalizeHomeWidgetOrder(undefined)).toEqual(defaultHomeWidgetOrder);
  });
});

describe("moveHomeWidget", () => {
  it("swaps with the neighbour", () => {
    expect(moveHomeWidget(defaultHomeWidgetOrder, "canteen", -1).slice(0, 3)).toEqual(["household", "canteen", "uni"]);
  });

  it("skips widgets that are not visible", () => {
    const visible = defaultHomeWidgetOrder.filter((id) => id !== "server");
    const moved = moveHomeWidget(defaultHomeWidgetOrder, "watchlist", 1, visible);
    expect(moved.slice(6)).toEqual(["finance", "server", "watchlist", "notes", "coc", "tischtennis"]);
  });

  it("does nothing at the edge", () => {
    expect(moveHomeWidget(defaultHomeWidgetOrder, "household", -1)).toEqual(defaultHomeWidgetOrder);
  });
});
