import { openUrl } from "@tauri-apps/plugin-opener";
import { Linking } from "react-native";
import { openLinksInBrowser } from "./desktopLinks";

let mockDesktop = false;
jest.mock("./desktop", () => ({
  get isDesktop() {
    return mockDesktop;
  }
}));
jest.mock("@tauri-apps/plugin-opener", () => ({ openUrl: jest.fn(() => Promise.resolve()) }));

const original = Linking.openURL;

afterEach(() => {
  Linking.openURL = original;
  mockDesktop = false;
});

it("leaves links alone outside the Windows app", () => {
  openLinksInBrowser();

  expect(Linking.openURL).toBe(original);
});

it("opens links in the default browser inside the Windows app", async () => {
  mockDesktop = true;
  openLinksInBrowser();

  await Linking.openURL("https://example.com");

  expect(openUrl).toHaveBeenCalledWith("https://example.com");
});
