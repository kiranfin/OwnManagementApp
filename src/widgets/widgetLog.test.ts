import AsyncStorage from "@react-native-async-storage/async-storage";
import { clearWidgetLog, logWidget, readWidgetLog } from "./widgetLog";

jest.mock("@react-native-async-storage/async-storage", () => require("@react-native-async-storage/async-storage/jest/async-storage-mock"));

beforeEach(async () => {
  jest.spyOn(console, "log").mockImplementation(() => undefined);
  await AsyncStorage.clear();
});
afterEach(() => jest.restoreAllMocks());

/** The log writes in the background, this waits until it has written. */
const settle = () => clearWidgetLog().then(() => undefined);

describe("widget log", () => {
  it("keeps the lines in order and adds the error text", async () => {
    logWidget("first");
    logWidget("second", new Error("boom"));
    await new Promise((resolve) => setTimeout(resolve, 20));
    const lines = await readWidgetLog();
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain("first");
    expect(lines[1]).toContain("second: boom");
  });

  it("keeps only the newest lines", async () => {
    for (let index = 0; index < 70; index += 1) logWidget(`line ${index}`);
    await new Promise((resolve) => setTimeout(resolve, 200));
    const lines = await readWidgetLog();
    expect(lines).toHaveLength(60);
    expect(lines.at(-1)).toContain("line 69");
  });

  it("starts empty after it was cleared", async () => {
    logWidget("a");
    await settle();
    expect(await readWidgetLog()).toEqual([]);
  });
});
