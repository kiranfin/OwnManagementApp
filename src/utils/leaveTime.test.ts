import { isValidWalkInput, leaveInfo, parseWalkMinutes } from "./leaveTime";
import { formatTime } from "./transit";

const departure = "2026-12-07T08:14:00+01:00";
const at = (time: string) => new Date(`2026-12-07T${time}:00+01:00`);

describe("leaveInfo", () => {
  it("leaves the walking time before the departure", () => {
    expect(leaveInfo(departure, 8, at("07:54"))).toEqual({ clock: formatTime("2026-12-07T08:06:00+01:00"), label: "Los in 12 Min" });
  });

  it("shows hours for long waits", () => {
    expect(leaveInfo(departure, 8, at("06:30"))?.label).toBe("Los in 1 Std. 36 Min");
  });

  it("says to go now between the leave time and the departure", () => {
    expect(leaveInfo(departure, 8, at("08:06"))?.label).toBe("Jetzt losgehen");
    expect(leaveInfo(departure, 8, at("08:12"))?.label).toBe("Jetzt losgehen");
  });

  it("says the train is missed once it has left", () => {
    expect(leaveInfo(departure, 8, at("08:14"))?.label).toBe("Bahn verpasst");
  });

  it("accepts a walking time of zero", () => {
    expect(leaveInfo(departure, 0, at("08:00"))).toEqual({ clock: formatTime(departure), label: "Los in 14 Min" });
  });

  it("shows nothing without walking time or departure", () => {
    expect(leaveInfo(departure, null, at("08:00"))).toBeNull();
    expect(leaveInfo(departure, undefined, at("08:00"))).toBeNull();
    expect(leaveInfo(null, 5, at("08:00"))).toBeNull();
    expect(leaveInfo("kaputt", 5, at("08:00"))).toBeNull();
  });
});

describe("walking time input", () => {
  it("reads whole minutes from 0 to 120", () => {
    expect(parseWalkMinutes("8")).toBe(8);
    expect(parseWalkMinutes(" 120 ")).toBe(120);
    expect(parseWalkMinutes("0")).toBe(0);
  });

  it("rejects empty, decimal, negative and too large values", () => {
    expect(parseWalkMinutes("")).toBeNull();
    expect(parseWalkMinutes("5,5")).toBeNull();
    expect(parseWalkMinutes("-3")).toBeNull();
    expect(parseWalkMinutes("121")).toBeNull();
  });

  it("allows an empty field as 'not set' but not garbage", () => {
    expect(isValidWalkInput("")).toBe(true);
    expect(isValidWalkInput("7")).toBe(true);
    expect(isValidWalkInput("abc")).toBe(false);
  });
});
