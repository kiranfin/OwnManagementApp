import { HexColor } from "react-native-android-widget";
import { CLICK_ACTIONS } from "./clickActions";
import { fitRows, widgetSize } from "./layout";
import { buildTransitView, DepartureView, TransitView } from "./models/transit";
import { Column, Divider, Gap, Grow, Icon, Inset, Pill, Row, RoundButton } from "./parts/blocks";
import { Label } from "./parts/Label";
import { WidgetShell } from "./parts/WidgetShell";
import { loadSource, readRecentTransit, transitSource } from "./sources";
import { WidgetColors } from "./theme";
import { defineWidget } from "./types";

type BusBahnData = { updatedAt: number | null; view: TransitView | null };

const LINK = "bus";
const DEPARTURE_ROW = 60;
const LEAVE_CARD = 62;
/** Opacity of the divider between two connections: 25 percent, as in the canvas. */
const DIVIDER_ALPHA = "40";

function LinePill({ colors, line, size }: { colors: WidgetColors; line: string; size?: number }) {
  return <Pill background={colors.tealT} color={colors.teal} size={size} text={line} />;
}

/** "in 6 Min, +2": the countdown as of the last update plus the delay. */
function subLine(departure: DepartureView) {
  return departure.delayText ? `${departure.countdown}, ${departure.delayText}` : departure.countdown;
}

function subColor(departure: DepartureView, colors: WidgetColors) {
  return departure.delay && departure.delay > 0 ? colors.warn : colors.ok;
}

function stand(updatedAt: number | null) {
  return updatedAt ? `Stand ${new Date(updatedAt).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}` : "";
}

function LeaveCard({ colors, view }: { colors: WidgetColors; view: TransitView }) {
  if (!view.leave) return null;
  return (
    <Inset background={colors.acc} style={{ alignItems: "center", flexDirection: "row", height: LEAVE_CARD, paddingHorizontal: 14 }}>
      <Icon color={colors.onAcc} icon="footprints" size={26} />
      <Gap width={12} />
      <Grow>
        <Label color={colors.onAcc} lineHeight={24} size={20} text={view.leave.label} weight={700} />
        <Label color={colors.onAcc} lineHeight={18} size={13} text={view.leave.detail} weight={500} />
      </Grow>
    </Inset>
  );
}

function DepartureRow({ colors, departure, last }: { colors: WidgetColors; departure: DepartureView; last: boolean }) {
  return (
    <Column style={{ width: "match_parent" }}>
      <Row style={{ height: DEPARTURE_ROW - 1 }}>
        <Grow>
          <Label color={colors.ink} lineHeight={20} size={15} text={departure.name} weight={600} />
          <Gap height={2} />
          <Row>
            <LinePill colors={colors} line={departure.line} />
            <Gap width={6} />
            <Grow>
              <Label color={colors.muted} lineHeight={18} size={13} text={departure.direction} />
            </Grow>
          </Row>
        </Grow>
        <Column style={{ alignItems: "flex-end" }}>
          <Label align="right" color={colors.ink} lineHeight={24} size={20} text={departure.clock} weight={700} />
          <Label align="right" color={subColor(departure, colors)} lineHeight={16} size={12} text={subLine(departure)} weight={600} />
        </Column>
      </Row>
      {last ? null : <Divider color={colors.line} />}
    </Column>
  );
}

function Large({ colors, data, height, view }: { colors: WidgetColors; data: BusBahnData; height: number; view: TransitView }) {
  const listHeight = height - 32 - 44 - 10 - (view.leave ? LEAVE_CARD + 10 : 0) - 4;
  const rows = view.departures.slice(0, fitRows(listHeight, DEPARTURE_ROW));
  return (
    <WidgetShell background={colors.teal} label="Bus und Bahn" link={LINK} padding={16}>
      <Row style={{ height: 44, paddingLeft: 2 }}>
        <Grow>
          <Label color={colors.tealT} lineHeight={22} size={17} text={view.place} weight={600} />
          <Label color={colors.tealT} lineHeight={16} size={12} text={stand(data.updatedAt)} weight={500} />
        </Grow>
        <RoundButton action={CLICK_ACTIONS.refreshTransit} background={colors.surface} color={colors.tealT} icon="refresh" label="Abfahrten aktualisieren" />
      </Row>
      <Gap height={10} />
      {view.leave ? (
        <Column style={{ width: "match_parent" }}>
          <LeaveCard colors={colors} view={view} />
          <Gap height={10} />
        </Column>
      ) : null}
      <Inset background={colors.surface} style={{ flex: 1, paddingHorizontal: 14, paddingVertical: 2 }}>
        {rows.map((departure, index) => (
          <DepartureRow colors={colors} departure={departure} key={departure.id} last={index === rows.length - 1} />
        ))}
      </Inset>
    </WidgetShell>
  );
}

/** Padding of the 4x2 card and the space the divider between its two columns takes (line plus margin). */
const MEDIUM_PADDING = 16;
const COLUMN_DIVIDER = 1 + 8 * 2;
/** Height in dp a 4x2 column needs for the stop, line, clock and the trip line below, with some air between. */
const MEDIUM_WITH_TRIP = 150;
/** Opacity of the trip line: 70 percent, so it reads as a detail under the clock. */
const TRIP_ALPHA = "B3";

/**
 * One departure of the 4x2 at a fixed width. With `flex` the columns were measured as wrap content first and the rows
 * on top (stop, line and direction) collapsed to almost no width, only a sliver of the line pill was left.
 * Stop and line on top, the clock in the middle and the trip at the bottom, spread over the height so a tall widget
 * has no empty band in the middle.
 */
function DepartureColumn({ colors, departure, showTrip, width }: { colors: WidgetColors; departure: DepartureView; showTrip: boolean; width: number }) {
  const trip = showTrip && departure.trip ? departure.trip : "";
  return (
    <Column style={{ height: "match_parent", justifyContent: "space-between", width }}>
      <Column style={{ width: "match_parent" }}>
        <Row>
          <Icon color={colors.tealT} icon="tram" size={18} />
          <Gap width={6} />
          <Grow>
            <Label color={colors.tealT} lineHeight={20} size={15} text={departure.name} weight={600} />
          </Grow>
        </Row>
        <Gap height={8} />
        <Row>
          <LinePill colors={colors} line={departure.line} />
          <Gap width={6} />
          <Grow>
            <Label color={colors.tealT} lineHeight={18} size={13} text={departure.direction} weight={500} />
          </Grow>
        </Row>
      </Column>
      <Column style={{ width: "match_parent" }}>
        <Label color={colors.tealT} lineHeight={40} size={36} text={departure.clock} weight={700} />
        <Label color={colors.tealT} lineHeight={18} size={13} text={subLine(departure)} weight={600} />
      </Column>
      {trip ? (
        <Column style={{ width: "match_parent" }}>
          <Label color={`${colors.tealT}${TRIP_ALPHA}` as HexColor} lineHeight={16} size={12} text={trip} weight={500} />
        </Column>
      ) : null}
    </Column>
  );
}

function Medium({ colors, height, view, width }: { colors: WidgetColors; height: number; view: TransitView; width: number }) {
  const [first, second] = view.departures;
  const divider = `${colors.tealT}${DIVIDER_ALPHA}` as HexColor;
  const inner = width - MEDIUM_PADDING * 2;
  const columnWidth = second ? Math.floor((inner - COLUMN_DIVIDER) / 2) : inner;
  const showTrip = height - MEDIUM_PADDING * 2 >= MEDIUM_WITH_TRIP;
  return (
    <WidgetShell background={colors.teal} label="Bus und Bahn" link={LINK} padding={MEDIUM_PADDING}>
      <Row style={{ alignItems: "flex-start", height: "match_parent" }}>
        {first ? <DepartureColumn colors={colors} departure={first} showTrip={showTrip} width={columnWidth} /> : null}
        {second ? (
          <Row style={{ height: "match_parent", width: "wrap_content" }}>
            <Row style={{ backgroundColor: divider, height: "match_parent", marginHorizontal: 8, width: 1 }} />
            <DepartureColumn colors={colors} departure={second} showTrip={showTrip} width={columnWidth} />
          </Row>
        ) : null}
      </Row>
    </WidgetShell>
  );
}

function Bar({ colors, view }: { colors: WidgetColors; view: TransitView }) {
  const [first, second] = view.departures;
  if (!first) return <Unavailable colors={colors} text="Keine Verbindung eingerichtet" />;
  return (
    <WidgetShell background={colors.teal} label="Bus und Bahn" link={LINK} paddingHorizontal={18} style={{ justifyContent: "center" }}>
      <Row>
        <Pill background={colors.tealT} color={colors.teal} size={14} text={first.line} />
        <Gap width={12} />
        <Grow>
          <Label color={colors.tealT} lineHeight={22} size={16} text={first.name} weight={600} />
          <Label color={colors.tealT} lineHeight={18} size={13} text={second ? `Richtung ${first.direction}, dann ${second.clock}` : `Richtung ${first.direction}`} weight={500} />
        </Grow>
        <Column style={{ alignItems: "flex-end" }}>
          <Label align="right" color={colors.tealT} lineHeight={28} size={24} text={first.clock} weight={700} />
          <Label align="right" color={colors.tealT} lineHeight={16} size={12} text={subLine(first)} weight={600} />
        </Column>
      </Row>
    </WidgetShell>
  );
}

function Small({ colors, view }: { colors: WidgetColors; view: TransitView }) {
  const first = view.departures[0];
  if (!first) return <Unavailable colors={colors} text="Keine Verbindung eingerichtet" />;
  return (
    <WidgetShell background={colors.teal} label="Bus und Bahn" link={LINK} paddingHorizontal={16} style={{ justifyContent: "center" }}>
      <Row>
        <Pill background={colors.tealT} color={colors.teal} size={14} text={first.line} />
        <Gap width={12} />
        <Column>
          <Label color={colors.tealT} lineHeight={28} size={24} text={first.clock} weight={700} />
          <Label color={colors.tealT} lineHeight={16} size={12} text={first.delayText ? `${first.name}, ${first.delayText}` : first.name} weight={600} />
        </Column>
      </Row>
    </WidgetShell>
  );
}

/** 2x2: the leave card when the place has a walking time, else the next departure on teal. */
function Square({ colors, view }: { colors: WidgetColors; view: TransitView }) {
  const first = view.departures[0];
  if (view.leave && first) {
    const [lead, rest] = view.leave.label.startsWith("Los in ") ? ["Los in", view.leave.label.slice("Los in ".length)] : ["", view.leave.label];
    return (
      <WidgetShell background={colors.acc} label="Bus und Bahn" link={LINK} padding={16} style={{ justifyContent: "space-between" }}>
        <Row>
          <Icon color={colors.onAcc} icon="footprints" size={20} />
          <Gap width={8} />
          <Grow>
            <Label color={colors.onAcc} lineHeight={18} size={14} text={first.name} weight={600} />
          </Grow>
        </Row>
        <Column>
          {lead ? <Label color={colors.onAcc} lineHeight={18} size={13} text={lead} weight={600} /> : null}
          <Label color={colors.onAcc} lineHeight={44} size={lead ? 40 : 28} text={rest} weight={700} />
          <Label color={colors.onAcc} lineHeight={16} size={12} text={view.leave.detail} weight={600} />
        </Column>
      </WidgetShell>
    );
  }
  if (!first) return <Unavailable colors={colors} text="Keine Verbindung eingerichtet" />;
  return (
    <WidgetShell background={colors.teal} label="Bus und Bahn" link={LINK} padding={16} style={{ justifyContent: "space-between" }}>
      <Row>
        <Icon color={colors.tealT} icon="tram" size={20} />
        <Gap width={8} />
        <Grow>
          <Label color={colors.tealT} lineHeight={18} size={14} text={first.name} weight={600} />
        </Grow>
      </Row>
      <Column>
        <Label color={colors.tealT} lineHeight={44} size={40} text={first.clock} weight={700} />
        <Label color={colors.tealT} lineHeight={16} size={12} text={`${first.line} ${first.direction}, ${subLine(first)}`} weight={600} />
      </Column>
    </WidgetShell>
  );
}

function Unavailable({ colors, text }: { colors: WidgetColors; text: string }) {
  return (
    <WidgetShell background={colors.teal} label="Bus und Bahn" link={LINK} padding={16} style={{ justifyContent: "center" }}>
      <Label color={colors.tealT} lineHeight={20} lines={2} size={15} text={text} weight={600} />
    </WidgetShell>
  );
}

/** The Bus und Bahn widget. Not saved on the device: without a connection it says so instead of showing old times. */
export const BusBahnWidget = defineWidget<BusBahnData>({
  fetch: async ({ now, session }) => {
    const result = await loadSource(await transitSource(session.userId));
    return { updatedAt: result.data ? new Date(result.data.generatedAt).getTime() : null, view: result.data ? buildTransitView(result.data, now) : null };
  },
  link: LINK,
  queryRoots: ["transit"],
  // Only departures of the last minutes from memory (the app's own loads count too), else the widget loads.
  read: ({ now, session }) => {
    const recent = readRecentTransit(session.userId, now);
    return recent.data ? { updatedAt: new Date(recent.data.generatedAt).getTime(), view: buildTransitView(recent.data, now) } : null;
  },
  title: "Bus und Bahn",
  view: (data, { colors }, { height, width }) => {
    if (!data.view) return <Unavailable colors={colors} text="Keine Verbindung" />;
    const size = widgetSize(width, height);
    if (size === "4x4") return <Large colors={colors} data={data} height={height} view={data.view} />;
    if (size === "4x2") return <Medium colors={colors} height={height} view={data.view} width={width} />;
    if (size === "4x1") return <Bar colors={colors} view={data.view} />;
    if (size === "2x2") return <Square colors={colors} view={data.view} />;
    return <Small colors={colors} view={data.view} />;
  }
});
