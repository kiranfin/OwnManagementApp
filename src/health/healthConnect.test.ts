import { dayRange, latestWeightPerDay, stepsPerHour } from "./healthConnect";

jest.mock("react-native-health-connect", () => ({
  FeatureStatus: { AVAILABLE: 2 },
  HealthConnectFeature: { READ_HEALTH_DATA_IN_BACKGROUND: 1 },
  SdkAvailabilityStatus: { SDK_AVAILABLE: 3 },
  aggregateGroupByDuration: jest.fn(),
  aggregateRecord: jest.fn(),
  getFeatureStatus: jest.fn(),
  getGrantedPermissions: jest.fn(),
  getSdkStatus: jest.fn(),
  initialize: jest.fn(),
  readRecords: jest.fn(),
  requestPermission: jest.fn()
}));

describe("dayRange", () => {
  it("spans exactly one local calendar day", () => {
    const { endTime, startTime } = dayRange("2026-12-10");
    expect(new Date(startTime).getTime()).toBe(new Date(2026, 11, 10).getTime());
    expect(new Date(endTime).getTime()).toBe(new Date(2026, 11, 11).getTime());
  });
});

describe("stepsPerHour", () => {
  it("puts each bucket into its local hour and keeps empty hours at zero", () => {
    const hours = stepsPerHour([
      { result: { COUNT_TOTAL: 820.4 }, startTime: new Date(2026, 11, 11, 7, 0).toISOString() },
      { result: { COUNT_TOTAL: 1450 }, startTime: new Date(2026, 11, 11, 12, 0).toISOString() }
    ]);

    expect(hours).toHaveLength(24);
    expect(hours[7]).toBe(820);
    expect(hours[12]).toBe(1450);
    expect(hours.reduce((sum, value) => sum + value, 0)).toBe(2270);
  });
});

describe("latestWeightPerDay", () => {
  it("keeps the last weighing of a day and sorts the days", () => {
    const morning = new Date(2026, 11, 9, 7, 0).toISOString();
    const evening = new Date(2026, 11, 9, 21, 0).toISOString();
    const earlier = new Date(2026, 11, 8, 8, 0).toISOString();
    const points = latestWeightPerDay([
      { time: evening, weight: { inKilograms: 79.84 } },
      { time: morning, weight: { inKilograms: 80.4 } },
      { time: earlier, weight: { inKilograms: 79.83 } }
    ]);

    expect(points).toEqual([
      { day: "2026-12-08", kg: 79.8 },
      { day: "2026-12-09", kg: 79.8 }
    ]);
  });
});
