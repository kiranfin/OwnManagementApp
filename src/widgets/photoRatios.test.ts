import { Image } from "react-native";
import { knownPhotoRatios, measurePhotoRatios } from "./photoRatios";

jest.mock("@react-native-async-storage/async-storage", () => require("@react-native-async-storage/async-storage/jest/async-storage-mock"));
jest.mock("./widgetLog", () => ({ logWidget: jest.fn() }));

const getSize = jest.spyOn(Image, "getSize");

describe("photo ratios", () => {
  it("measures a photo once, keeps the ratio for the next draw and skips photos that cannot be measured", async () => {
    getSize.mockImplementation(async (url: string) => {
      if (url === "broken") throw new Error("404");
      return { height: 300, width: 400 };
    });

    expect(await knownPhotoRatios(["a.jpg"])).toEqual({});
    expect(await measurePhotoRatios(["a.jpg", "a.jpg", "broken", null])).toEqual({ "a.jpg": 4 / 3 });
    expect(getSize).toHaveBeenCalledTimes(2);

    await measurePhotoRatios(["a.jpg"]);
    expect(getSize).toHaveBeenCalledTimes(2);
    expect(await knownPhotoRatios(["a.jpg", null])).toEqual({ "a.jpg": 4 / 3 });
  });
});
