import { CLICK_ACTIONS } from "./clickActions";
import { fitRows, widgetSize } from "./layout";
import { buildUniWidgetView, UniWidgetView } from "./models/uni";
import { Column, Divider, Gap, Grow, Icon, Inset, Row } from "./parts/blocks";
import { RoundCheck } from "./parts/checks";
import { Label } from "./parts/Label";
import { CHIP_DAY_HEIGHT, ChipWeek, CourseTile, DotWeek } from "./parts/UniWeekParts";
import { StatusLine, WidgetShell } from "./parts/WidgetShell";
import { combineCached, loadSource, readSource, uniTodaySource, uniWeekSource } from "./sources";
import { WidgetColors } from "./theme";
import { defineWidget } from "./types";
import { UniAgendaRow } from "../utils/uniWeek";

type UniData = { offline: boolean; updatedAt: number | null; view: UniWidgetView | null };
type Props = { colors: WidgetColors; data: UniData; view: UniWidgetView };

const LINK = "uni";
const TITLE = "Uni";
const AGENDA_ROW = 46;
const AGENDA_SLOT = AGENDA_ROW + 1;

/** "Uni" with the cap, and on the right the week, the headline or "Stand 08:02" when the last load failed. */
function Header({ colors, data, right }: { colors: WidgetColors; data: UniData; right?: string }) {
  return (
    <Row style={{ height: 20 }}>
      <Icon color={colors.plumT} icon="cap" size={16} />
      <Gap width={6} />
      <Grow>
        <Label color={colors.plumT} lineHeight={20} size={15} text={TITLE} weight={600} />
      </Grow>
      {data.offline ? <StatusLine color={colors.plumT} updatedAt={data.updatedAt} /> : right ? <Label color={colors.plumT} lineHeight={16} size={12} text={right} weight={600} /> : null}
    </Row>
  );
}

function AgendaRow({ colors, row }: { colors: WidgetColors; row: UniAgendaRow }) {
  return (
    <Row style={{ height: AGENDA_ROW }}>
      <Column style={{ width: 46 }}>
        <Label color={colors.ink} lineHeight={18} size={13} text={row.time} weight={600} />
      </Column>
      <CourseTile colors={colors} course={row.course} size={28} />
      <Gap width={10} />
      <Grow>
        <Label color={colors.ink} lineHeight={18} size={14} text={row.title} weight={600} />
        {row.detail ? <Label color={colors.muted} lineHeight={16} size={12} text={row.detail} /> : null}
      </Grow>
      {row.todoId ? <RoundCheck action={CLICK_ACTIONS.tickUniDeadline} actionData={{ id: row.todoId }} borderColor={colors.strong} height={AGENDA_ROW} label={`${row.title} erledigen`} /> : null}
    </Row>
  );
}

function Large({ colors, data, height, view }: Props & { height: number }) {
  const rows = view.agenda.slice(0, fitRows(height - 32 - 20 - 10 - (CHIP_DAY_HEIGHT + 12) - 10 - 8, AGENDA_SLOT));
  return (
    <WidgetShell background={colors.plum} label={`${TITLE}, ${view.headline}`} link={LINK} padding={16}>
      <Header colors={colors} data={data} right={view.weekLabel} />
      <Gap height={10} />
      <Inset background={colors.surface} style={{ padding: 6 }}>
        <ChipWeek colors={colors} days={view.days} />
      </Inset>
      <Gap height={10} />
      <Inset background={colors.surface} style={{ flex: 1, paddingHorizontal: 12, paddingVertical: 4 }}>
        {rows.map((row, index) => (
          <Column key={row.key} style={{ width: "match_parent" }}>
            <AgendaRow colors={colors} row={row} />
            {index < rows.length - 1 ? <Divider color={colors.line} /> : null}
          </Column>
        ))}
        {rows.length === 0 ? <Label color={colors.muted} lineHeight={20} size={14} text="Diese Woche steht nichts mehr an" /> : null}
      </Inset>
    </WidgetShell>
  );
}

function Week({ colors, data, view }: Props) {
  return (
    <WidgetShell background={colors.plum} label={`${TITLE}, ${view.headline}`} link={LINK} padding={14}>
      <Header colors={colors} data={data} right={view.weekLabel} />
      <Gap height={8} />
      <Inset background={colors.surface} style={{ padding: 6 }}>
        <ChipWeek colors={colors} days={view.days} />
      </Inset>
    </WidgetShell>
  );
}

function Strip({ colors, view }: Props) {
  return (
    <WidgetShell background={colors.plum} label={`${TITLE}, ${view.headline}`} link={LINK} paddingHorizontal={12} style={{ justifyContent: "center" }}>
      <DotWeek colors={colors} days={view.days} faint={colors.faint} ink={colors.plumT} label="date" size={24} />
    </WidgetShell>
  );
}

/** What comes next on a surface inset: tile, the big value and a line without countdown (widgets do not tick). */
function NextInset({ colors, view }: { colors: WidgetColors; view: UniWidgetView }) {
  const next = view.next;
  return (
    <Inset background={colors.surface} radius={14} style={{ paddingHorizontal: 10, paddingVertical: 8 }}>
      <Row>
        {next ? <CourseTile colors={colors} course={next.course} size={28} /> : null}
        {next ? <Gap width={8} /> : null}
        <Grow>
          <Label color={colors.ink} lineHeight={18} size={14} text={next ? next.value : "Nichts geplant"} weight={700} />
          <Label color={colors.muted} lineHeight={16} size={12} text={next ? next.short : view.weekLabel} />
        </Grow>
      </Row>
    </Inset>
  );
}

function Square({ colors, data, view }: Props) {
  return (
    <WidgetShell background={colors.plum} label={`${TITLE}, ${view.headline}`} link={LINK} padding={14}>
      <Header colors={colors} data={data} />
      <Gap height={8} />
      <DotWeek colors={colors} days={view.days} faint={colors.faint} ink={colors.plumT} label="date" size={20} />
      <Grow />
      <NextInset colors={colors} view={view} />
    </WidgetShell>
  );
}

function Small({ colors, data, view }: Props) {
  return (
    <WidgetShell background={colors.plum} label={`${TITLE}, ${view.headline}`} link={LINK} paddingHorizontal={10} style={{ justifyContent: "center" }}>
      <Row style={{ height: 18, paddingHorizontal: 4 }}>
        <Icon color={colors.plumT} icon="cap" size={14} />
        <Gap width={6} />
        {data.offline ? <StatusLine color={colors.plumT} updatedAt={data.updatedAt} /> : <Label color={colors.plumT} lineHeight={18} size={13} text={view.headline} weight={600} />}
      </Row>
      <Gap height={8} />
      <DotWeek colors={colors} days={view.days} faint={colors.faint} ink={colors.plumT} label="letter" size={20} />
    </WidgetShell>
  );
}

/** Without a calendar link (or without any data yet) the widget points to the setup in the app. */
function NotReady({ colors, offline }: { colors: WidgetColors; offline: boolean }) {
  const title = offline ? "Uni konnte nicht laden" : "Uni einrichten";
  return (
    <WidgetShell background={colors.surface} label={title} link={offline ? LINK : "uni/einstellungen"} padding={16} style={{ justifyContent: "center" }}>
      <Label color={colors.ink} lineHeight={20} lines={2} size={15} text={title} weight={600} />
      <Label color={colors.muted} lineHeight={18} lines={2} size={13} text={offline ? "Tippen öffnet die App" : "Kalender Links in der App einfügen"} />
    </WidgetShell>
  );
}

/** The Uni widget, variant "Woche" of the Uni widget canvas: the week with chips or dots and what comes next. */
export const UniWidget = defineWidget<UniData>({
  fetch: async ({ now, session }) => {
    const [today, week] = await Promise.all([loadSource(uniTodaySource(session.userId)), loadSource(uniWeekSource(session.userId, now))]);
    return { ...combineCached([today, week]), view: today.data ? buildUniWidgetView(today.data, week.data?.events ?? [], now) : null };
  },
  link: LINK,
  queryRoots: ["uni"],
  read: ({ now, session }) => {
    const today = readSource(uniTodaySource(session.userId));
    const week = readSource(uniWeekSource(session.userId, now));
    return today.data ? { offline: false, updatedAt: today.updatedAt, view: buildUniWidgetView(today.data, week.data?.events ?? [], now) } : null;
  },
  title: TITLE,
  view: (data, { colors }, { height, width }) => {
    const view = data.view;
    if (!view || !view.setUp) return <NotReady colors={colors} offline={!view} />;

    const size = widgetSize(width, height);
    if (size === "4x4") return <Large colors={colors} data={data} height={height} view={view} />;
    if (size === "4x2") return <Week colors={colors} data={data} view={view} />;
    if (size === "4x1") return <Strip colors={colors} data={data} view={view} />;
    if (size === "2x2") return <Square colors={colors} data={data} view={view} />;
    return <Small colors={colors} data={data} view={view} />;
  }
});
