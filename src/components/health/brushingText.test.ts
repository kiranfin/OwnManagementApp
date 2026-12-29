import { BrushingSession } from "../../types";
import { sessionsByDay } from "../../utils/brushing";
import { brushingTileText } from "./brushingText";

const at = (day: number, hour: number) =>
  ({ day: `2026-12-${day}`, id: `${day}-${hour}`, startedAt: new Date(2026, 11, day, hour).toISOString() }) as BrushingSession;

describe("brushingTileText", () => {
  it("names the evening as missing once the morning is done", () => {
    expect(brushingTileText(sessionsByDay([at(28, 7)]), "2026-12-28", 2)).toEqual({ detail: "Abends fehlt noch", headline: "1 von 2" });
  });

  it("shows the streak once the day is complete and never counts past the goal", () => {
    const byDay = sessionsByDay([at(27, 7), at(27, 22), at(28, 7), at(28, 13), at(28, 22)]);

    expect(brushingTileText(byDay, "2026-12-28", 2)).toEqual({ detail: "2 Tage in Folge", headline: "2 von 2" });
  });
});
