import { getStateFromPath } from "@react-navigation/native";
import { linking } from "./linking.web";

const routesOf = (path: string) => getStateFromPath(path, linking.config)?.routes.map((route) => route.name);

describe("addresses of the Windows app", () => {
  it("opens a page on top of Heute, so back leads there", () => {
    expect(routesOf("todos")).toEqual(["TodayHome", "TodosList"]);
    expect(routesOf("einstellungen")).toEqual(["TodayHome", "SettingsHome"]);
  });

  it("reads an invite link without tabs", () => {
    expect(getStateFromPath("join/abc123", linking.config)?.routes.at(-1)).toMatchObject({ name: "JoinHousehold", params: { code: "abc123" } });
  });
});
