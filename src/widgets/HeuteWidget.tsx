import { HexColor } from "react-native-android-widget";
import { CLICK_ACTIONS } from "./clickActions";
import { fitRows, widgetSize } from "./layout";
import { HeuteView, TileView, TodoRowView, buildHeuteView } from "./models/heute";
import { Column, Divider, Gap, Grow, Icon, Inset, Pill, Row } from "./parts/blocks";
import { RoundCheck } from "./parts/checks";
import { Label } from "./parts/Label";
import { StatusLine, WidgetShell } from "./parts/WidgetShell";
import { birthdaysSource, combineCached, dashboardSource, loadSource, readRecentTransit, readSource, todosSource, transitSource } from "./sources";
import { WidgetColors } from "./theme";
import { defineWidget, WidgetContext } from "./types";
import { weatherWidgetIcon } from "./icons";

type HeuteData = { offline: boolean; updatedAt: number | null; view: HeuteView };

const LINK = "heute";
const ROW_4X4 = 38;
const ROW_4X2 = 38;

function tileColors(kind: TileView["kind"], colors: WidgetColors): { background: HexColor; text: HexColor } {
  if (kind === "household") return { background: colors.green, text: colors.greenT };
  if (kind === "transit") return { background: colors.teal, text: colors.tealT };
  return { background: colors.red, text: colors.redT };
}

function Numeral({ colors, size, view }: { colors: WidgetColors; size: number; view: HeuteView }) {
  return <Label color={colors.accT} lineHeight={size - 4} size={size} text={String(view.day)} weight={700} />;
}

function WeatherChip({ colors, view }: { colors: WidgetColors; view: HeuteView }) {
  if (!view.weather) return null;
  return (
    <Row style={{ alignItems: "center", backgroundColor: colors.blue, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, width: "wrap_content" }}>
      <Icon color={colors.blueT} icon={weatherWidgetIcon(view.weather.kind)} size={18} />
      <Gap width={6} />
      <Label color={colors.blueT} lineHeight={20} size={15} text={view.weather.temperature} weight={700} />
    </Row>
  );
}

function TodoRight({ colors, row }: { colors: WidgetColors; row: TodoRowView }) {
  if (row.right.kind === "pill") {
    const tone = row.right.tone === "green" ? { background: colors.green, text: colors.greenT } : { background: colors.amber, text: colors.amberT };
    return <Pill background={tone.background} color={tone.text} text={row.right.text} />;
  }
  return <Label color={row.right.kind === "overdue" ? colors.bad : colors.muted} lineHeight={16} size={12} text={row.right.text} weight={row.right.kind === "overdue" ? 600 : 400} />;
}

function TodoRow4x4({ colors, last, row }: { colors: WidgetColors; last: boolean; row: TodoRowView }) {
  return (
    <Column style={{ width: "match_parent" }}>
      <Row style={{ height: ROW_4X4 - 1 }}>
        <RoundCheck action={CLICK_ACTIONS.tickTodo} actionData={{ id: row.id }} borderColor={row.overdue ? colors.bad : colors.strong} height={ROW_4X4 - 1} label={`${row.title} abhaken`} />
        <Grow>
          <Label color={colors.ink} lineHeight={20} size={15} text={row.title} weight={500} />
        </Grow>
        <TodoRight colors={colors} row={row} />
      </Row>
      {last ? null : <Divider color={colors.line} />}
    </Column>
  );
}

function TodoRow4x2({ colors, row }: { colors: WidgetColors; row: TodoRowView }) {
  return (
    <Row style={{ height: ROW_4X2 }}>
      <RoundCheck action={CLICK_ACTIONS.tickTodo} actionData={{ id: row.id }} borderColor={row.overdue ? colors.bad : colors.strong} height={ROW_4X2} label={`${row.title} abhaken`} />
      <Grow>
        <Label color={colors.ink} lineHeight={18} size={15} text={row.title} weight={500} />
        <Label color={row.overdue ? colors.bad : colors.muted} lineHeight={16} size={12} text={row.subtitle} />
      </Grow>
    </Row>
  );
}

function Tiles({ colors, tiles }: { colors: WidgetColors; tiles: TileView[] }) {
  return (
    <Row style={{ alignItems: "flex-start", height: 64 }}>
      {tiles.map((tile, index) => {
        const tone = tileColors(tile.kind, colors);
        return (
          <Grow key={tile.kind} style={{ marginLeft: index ? 8 : 0 }}>
            <Inset background={tone.background} radius={14} style={{ height: 64, padding: 10 }}>
              <Label color={tone.text} lineHeight={16} size={12} text={tile.title} weight={600} />
              <Gap height={6} />
              <Label color={tone.text} lineHeight={20} size={15} text={tile.value} weight={700} />
            </Inset>
          </Grow>
        );
      })}
    </Row>
  );
}

function Large({ colors, data, height }: { colors: WidgetColors; data: HeuteData; height: number }) {
  const { view } = data;
  const rowCount = fitRows(height - 36 - 56 - 14 - 20 - 14 - (view.tiles.length ? 64 : 0), ROW_4X4, 4);
  const rows = view.rows.slice(0, rowCount);
  return (
    <WidgetShell background={colors.surface} label="Heute" link={LINK} padding={18}>
      <Row style={{ height: 56 }}>
        <Numeral colors={colors} size={56} view={view} />
        <Gap width={14} />
        <Grow>
          <Label color={colors.ink} lineHeight={24} size={18} text={view.weekday} weight={600} />
          <Label color={colors.muted} lineHeight={18} size={14} text={`${view.month}, ${view.countText}`} />
        </Grow>
        <WeatherChip colors={colors} view={view} />
      </Row>
      <Gap height={14} />
      <Row>
        <Grow>
          <Label color={colors.muted} lineHeight={16} size={12} text="Todos" weight={600} />
        </Grow>
        {data.offline ? <StatusLine color={colors.muted} updatedAt={data.updatedAt} /> : null}
      </Row>
      <Gap height={4} />
      {rows.map((row, index) => (
        <TodoRow4x4 colors={colors} key={row.id} last={index === rows.length - 1} row={row} />
      ))}
      <Grow />
      {view.tiles.length ? <Tiles colors={colors} tiles={view.tiles} /> : null}
    </WidgetShell>
  );
}

function Medium({ colors, data }: { colors: WidgetColors; data: HeuteData }) {
  const { view } = data;
  return (
    <WidgetShell background={colors.surface} label="Heute" link={LINK} padding={16}>
      <Row style={{ alignItems: "flex-start", height: "match_parent" }}>
        <Column style={{ height: "match_parent", justifyContent: "space-between", width: 100 }}>
          <Column>
            <Numeral colors={colors} size={56} view={view} />
            <Gap height={6} />
            <Label color={colors.ink} lineHeight={22} size={16} text={view.weekday} weight={600} />
            <Label color={colors.muted} lineHeight={18} size={14} text={view.month} />
          </Column>
          <Column>
            <Label color={colors.muted} lineHeight={16} lines={2} size={12} text={view.countText} weight={600} />
            {data.offline ? <StatusLine color={colors.muted} updatedAt={data.updatedAt} /> : null}
          </Column>
        </Column>
        <Gap width={14} />
        <Grow style={{ justifyContent: "center" }}>
          {view.rows.slice(0, 3).map((row) => (
            <TodoRow4x2 colors={colors} key={row.id} row={row} />
          ))}
        </Grow>
      </Row>
    </WidgetShell>
  );
}

function Bar({ colors, view }: { colors: WidgetColors; view: HeuteView }) {
  return (
    <WidgetShell background={colors.surface} label="Heute" link={LINK} paddingHorizontal={18} style={{ justifyContent: "center" }}>
      <Row>
        <Numeral colors={colors} size={40} view={view} />
        <Gap width={14} />
        <Grow>
          <Label color={colors.ink} lineHeight={22} size={16} text={`${view.weekday}, ${view.day}. ${view.month}`} weight={600} />
          <Label color={colors.muted} lineHeight={18} size={13} text={view.next} />
        </Grow>
        {view.weather ? (
          <Inset background={colors.blue} radius={12} style={{ paddingHorizontal: 10, paddingVertical: 6, width: "wrap_content" }}>
            <Label color={colors.blueT} lineHeight={22} size={18} text={view.weather.temperature} weight={700} />
          </Inset>
        ) : null}
      </Row>
    </WidgetShell>
  );
}

function Small({ colors, view }: { colors: WidgetColors; view: HeuteView }) {
  return (
    <WidgetShell background={colors.surface} label="Heute" link={LINK} paddingHorizontal={16} style={{ justifyContent: "center" }}>
      <Row>
        <Numeral colors={colors} size={40} view={view} />
        <Gap width={12} />
        <Column>
          <Label color={colors.ink} lineHeight={20} size={15} text={view.weekday} weight={600} />
          <Label color={colors.muted} lineHeight={18} size={13} text={`${view.counts.open} offen`} />
        </Column>
      </Row>
    </WidgetShell>
  );
}

function Square({ colors, view }: { colors: WidgetColors; view: HeuteView }) {
  const weather = view.weather ? `${view.weather.temperature}, ${view.weather.rainShort}` : "";
  return (
    <WidgetShell background={colors.surface} label="Heute" link={LINK} padding={16} style={{ justifyContent: "space-between" }}>
      <Column>
        <Numeral colors={colors} size={56} view={view} />
        <Gap height={6} />
        <Label color={colors.ink} lineHeight={22} size={16} text={view.weekday} weight={600} />
      </Column>
      <Column>
        <Divider color={colors.line} />
        <Gap height={8} />
        <Label color={view.counts.overdue ? colors.bad : colors.ink} lineHeight={18} size={13} text={view.countText} weight={600} />
        {weather ? <Label color={colors.muted} lineHeight={18} size={13} text={weather} /> : null}
      </Column>
    </WidgetShell>
  );
}

function HeuteLayout({ colors, data, height, width }: { colors: WidgetColors; data: HeuteData; height: number; width: number }) {
  const { view } = data;
  const size = widgetSize(width, height);
  if (size === "4x4") return <Large colors={colors} data={data} height={height} />;
  if (size === "4x2") return <Medium colors={colors} data={data} />;
  if (size === "4x1") return <Bar colors={colors} view={view} />;
  if (size === "2x2") return <Square colors={colors} view={view} />;
  return <Small colors={colors} view={view} />;
}

async function readData({ now, session }: WidgetContext) {
  const parts = {
    birthdays: readSource(birthdaysSource(session.userId)),
    dashboard: readSource(dashboardSource(session.userId)),
    todos: readSource(todosSource(session.userId)),
    transit: readRecentTransit(session.userId, now)
  };
  if (!parts.todos.data && !parts.dashboard.data) return null;
  const meta = combineCached([parts.todos, parts.dashboard]);
  const view = buildHeuteView({ birthdays: parts.birthdays.data, dashboard: parts.dashboard.data, todos: parts.todos.data, transit: parts.transit.data }, now);
  return { offline: false, updatedAt: meta.updatedAt, view };
}

/** The Heute widget: date, today's todos and tiles for Haushalt, the next departure and birthdays. */
export const HeuteWidget = defineWidget<HeuteData>({
  fetch: async ({ now, session }) => {
    const transit = await transitSource(session.userId);
    const [todos, dashboard, birthdays, departures] = await Promise.all([
      loadSource(todosSource(session.userId)),
      loadSource(dashboardSource(session.userId)),
      loadSource(birthdaysSource(session.userId)),
      loadSource(transit)
    ]);
    const meta = combineCached([todos, dashboard, birthdays]);
    return { offline: meta.offline, updatedAt: meta.updatedAt, view: buildHeuteView({ birthdays: birthdays.data, dashboard: dashboard.data, todos: todos.data, transit: departures.data }, now) };
  },
  link: LINK,
  queryRoots: ["todos", "dashboard", "birthdays", "household", "transit"],
  read: readData,
  title: "Heute",
  view: (data, { colors }, size) => <HeuteLayout colors={colors} data={data} height={size.height} width={size.width} />
});
