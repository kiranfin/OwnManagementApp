import { NutritionDay } from "../../types";
import { buildStepsView } from "./steps";

const now = new Date(2026, 11, 11, 17, 40);
const day = { activity: { activeKcal: 320, steps: 7000 }, day: "2026-12-11", goal: { stepLengthCm: 72, steps: 10000 } } as NutritionDay;
const range = [
  { activeKcal: 0, day: "2026-12-08", steps: 10560 },
  { activeKcal: 0, day: "2026-12-09", steps: 10870 },
  { activeKcal: 0, day: "2026-12-10", steps: 11020 }
];

describe("buildStepsView", () => {
  it("takes the live read when it is newer and counts the streak before today", () => {
    const view = buildStepsView({ day, liveSteps: 7842, now, range, readTime: null });

    expect(view.steps).toBe("7.842");
    expect(view.goalLine).toBe("von 10.000");
    expect(view.percent).toBe("78 %");
    expect(view.km).toBe("5,6 km");
    expect(view.rest).toEqual({ label: "Bis zum Ziel", value: "2.158" });
    expect(view.streak).toBe("3 Tage in Folge geschafft");
    expect(view.readAt).toBe(now.getTime());
    expect(view.stale).toBe(false);
    expect(view.week).toHaveLength(7);
    expect(view.week[6]).toMatchObject({ current: true, reached: false, value: 7842 });
    expect(view.week[5]).toMatchObject({ reached: true, value: 11020 });
  });

  it("marks an old read of the app as stale and caps the bar when the goal is passed", () => {
    const view = buildStepsView({ day: { ...day, activity: { activeKcal: 500, steps: 11204 } }, liveSteps: null, now, range: [], readTime: now.getTime() - 3 * 60 * 60_000 });

    expect(view.goalLine).toBe("Ziel geschafft");
    expect(view.percent).toBe("112 %");
    expect(view.share).toBe(100);
    expect(view.stale).toBe(true);
    expect(view.streak).toBe("1 Tag in Folge geschafft");
  });
});
