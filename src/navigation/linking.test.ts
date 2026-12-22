import { getStateFromPath } from "@react-navigation/native";
import { linking } from "./linking";

const stateOf = (path: string) => getStateFromPath(path, linking.config);

/** The params of the innermost route of a link. */
function paramsOf(path: string) {
  let route = stateOf(path)?.routes[0] as { params?: Record<string, unknown>; state?: { routes: unknown[] } } | undefined;
  while (route?.state) route = route.state.routes[route.state.routes.length - 1] as typeof route;
  return route?.params;
}

describe("deep links", () => {
  it("reads the amount of the water shortcut", () => {
    expect(paramsOf("health/wasser?add=250")).toMatchObject({ add: 250 });
  });

  it("drops an amount that is not sensible", () => {
    for (const bad of ["abc", "0", "-1", "5000"]) expect(paramsOf(`health/wasser?add=${bad}`)?.add).toBeUndefined();
  });

  it("opens the water screen without adding anything for a plain link", () => {
    expect(paramsOf("health/wasser")?.add).toBeUndefined();
  });

  it("keeps the create flags of the other shortcuts", () => {
    expect(paramsOf("todos?create=1")).toMatchObject({ create: true });
    expect(paramsOf("einkauf?create=1")).toMatchObject({ create: true });
  });

  it("opens the Vorlesungen screens", () => {
    const routeOf = (path: string) => {
      let route = stateOf(path)?.routes[0] as { name: string; state?: { routes: unknown[] } } | undefined;
      while (route?.state) route = route.state.routes[route.state.routes.length - 1] as typeof route;
      return route?.name;
    };

    expect(routeOf("vorlesungen")).toBe("Lectures");
    expect(routeOf("vorlesungen/verbinden")).toBe("LecturesConnect");
    expect(routeOf("vorlesungen/faecher")).toBe("LecturesLink");
  });

  it("opens the Uni screens", () => {
    const routeOf = (path: string) => {
      let route = stateOf(path)?.routes[0] as { name: string; state?: { routes: unknown[] } } | undefined;
      while (route?.state) route = route.state.routes[route.state.routes.length - 1] as typeof route;
      return route?.name;
    };

    expect(routeOf("uni")).toBe("Uni");
    expect(routeOf("uni/zuordnen")).toBe("UniAssign");
    expect(routeOf("uni/einstellungen")).toBe("UniSettings");
  });
});
