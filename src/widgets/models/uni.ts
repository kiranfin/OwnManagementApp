import { UniEvent, UniToday } from "../../types";
import { startOfWeek, widgetState } from "../../utils/uni";
import { weekLabel } from "../../utils/uniEvents";
import { todayHeadline } from "../../utils/uniToday";
import { buildUniWeek, uniAgenda, UniAgendaRow, uniNextUp, UniNextUp, UniWeekDay } from "../../utils/uniWeek";

/** Everything the Uni widget draws, worked out once for all sizes. */
export type UniWidgetView = {
  agenda: UniAgendaRow[];
  days: UniWeekDay[];
  failing: boolean;
  /** "3 Termine heute", "2 Abgaben heute", "3 Prüfungen", or the week when nothing is coming. */
  headline: string;
  next: UniNextUp | null;
  /** False without a calendar link: the widget then asks to set Uni up. */
  setUp: boolean;
  weekLabel: string;
};

/** The current week (Monday to Sunday), what comes next and the list rows, from the Heute answer and the dates of the week. */
export function buildUniWidgetView(today: UniToday, events: UniEvent[], now: Date): UniWidgetView {
  const weekStart = startOfWeek(now);
  const label = weekLabel(weekStart);
  const next = uniNextUp(today, now);

  return {
    agenda: uniAgenda(today, now),
    days: buildUniWeek(events, today.deadlines, weekStart, now),
    failing: today.status.failing,
    headline: next ? todayHeadline(widgetState(today, now), today, now) : label,
    next,
    setUp: today.status.feeds > 0,
    weekLabel: label
  };
}
