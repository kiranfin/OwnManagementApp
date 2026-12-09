import { FlexWidget } from "react-native-android-widget";
import { weatherWidgetIcon } from "./icons";
import { widgetSize } from "./layout";
import { DayView, HourView, WeatherView, buildWeatherView } from "./models/weather";
import { Column, Gap, Grow, Icon, Inset, Row } from "./parts/blocks";
import { Clock } from "./parts/Clock";
import { Label } from "./parts/Label";
import { StatusLine, WidgetShell } from "./parts/WidgetShell";
import { loadSource, weatherSource } from "./sources";
import { WidgetColors } from "./theme";
import { defineWidget } from "./types";

type WetterData = { offline: boolean; updatedAt: number | null; view: WeatherView | null };

const LINK = "wetter";
const BAR_STEPS = 100;

function HourColumn({ colors, hour, first }: { colors: WidgetColors; first: boolean; hour: HourView }) {
  return (
    <Column style={{ alignItems: "center", flex: 1 }}>
      <Label align="center" color={first ? colors.accT : colors.muted} lineHeight={16} size={12} text={hour.label} weight={600} />
      <Gap height={4} />
      <Icon color={hour.isWet ? colors.blueT : colors.muted} icon={weatherWidgetIcon(hour.kind)} size={20} />
      <Gap height={4} />
      <Label align="center" color={colors.ink} lineHeight={18} size={14} text={hour.temperature} weight={600} />
    </Column>
  );
}

function HourStrip({ colors, hours, grow }: { colors: WidgetColors; grow?: boolean; hours: HourView[] }) {
  return (
    <Inset background={colors.surface} style={{ alignItems: "center", flex: grow ? 1 : undefined, flexDirection: "row", paddingHorizontal: 8, paddingVertical: 10 }}>
      {hours.map((hour, index) => (
        <HourColumn colors={colors} first={index === 0} hour={hour} key={hour.label} />
      ))}
    </Inset>
  );
}

function DayRow({ colors, day }: { colors: WidgetColors; day: DayView }) {
  const left = Math.round(day.barLeft * BAR_STEPS);
  const width = Math.max(1, Math.round(day.barWidth * BAR_STEPS));
  return (
    <Row style={{ height: 30 }}>
      <FlexWidget style={{ width: 34 }}>
        <Label color={colors.blueT} lineHeight={20} size={14} text={day.weekday} weight={600} />
      </FlexWidget>
      <Icon color={colors.blueT} icon={weatherWidgetIcon(day.kind)} size={18} />
      <FlexWidget style={{ width: 28 }}>
        <Label align="right" color={colors.blueT} lineHeight={20} size={14} text={day.low} weight={600} />
      </FlexWidget>
      <Gap width={8} />
      <Row style={{ backgroundColor: colors.surface, borderRadius: 3, flex: 1, height: 6, width: "wrap_content" }}>
        {left > 0 ? <FlexWidget style={{ flex: left, height: 6 }} /> : null}
        <FlexWidget style={{ backgroundColor: colors.blueT, borderRadius: 3, flex: width, height: 6 }} />
        <FlexWidget style={{ flex: Math.max(1, BAR_STEPS - left - width), height: 6 }} />
      </Row>
      <Gap width={8} />
      <FlexWidget style={{ width: 28 }}>
        <Label color={colors.blueT} lineHeight={20} size={14} text={day.high} weight={600} />
      </FlexWidget>
    </Row>
  );
}

function Large({ colors, data, view }: { colors: WidgetColors; data: WetterData; view: WeatherView }) {
  return (
    <WidgetShell background={colors.blue} label="Wetter" link={LINK} padding={16}>
      <Row style={{ height: 64 }}>
        <Icon color={colors.blueT} icon={weatherWidgetIcon(view.kind)} size={52} strokeWidth={1.6} />
        <Gap width={14} />
        <Label color={colors.blueT} lineHeight={56} size={52} text={view.temperature} weight={700} />
        <Grow>
          <Label align="right" color={colors.blueT} lineHeight={20} size={15} text={view.place} weight={600} />
          <Label align="right" color={colors.blueT} lineHeight={18} size={13} text={`Gefühlt ${view.feelsLike}, ${view.dayRange}`} />
        </Grow>
      </Row>
      <Gap height={10} />
      {data.offline ? <StatusLine color={colors.blueT} updatedAt={data.updatedAt} /> : <Label color={colors.blueT} lineHeight={18} lines={2} size={14} text={view.rainTitle} weight={500} />}
      <Gap height={10} />
      <HourStrip colors={colors} hours={view.hours} />
      <Gap height={10} />
      <Column style={{ paddingHorizontal: 4, width: "match_parent" }}>
        {view.days.map((day) => (
          <DayRow colors={colors} day={day} key={day.weekday} />
        ))}
      </Column>
    </WidgetShell>
  );
}

function Medium({ colors, data, view }: { colors: WidgetColors; data: WetterData; view: WeatherView }) {
  return (
    <WidgetShell background={colors.blue} label="Wetter" link={LINK} paddingHorizontal={16} paddingVertical={14}>
      <Row style={{ height: 48 }}>
        <Label color={colors.blueT} lineHeight={46} size={42} text={view.temperature} weight={700} />
        <Gap width={12} />
        <Grow>
          <Label color={colors.blueT} lineHeight={20} size={15} text={view.rainShort} weight={600} />
          {data.offline ? <StatusLine color={colors.blueT} updatedAt={data.updatedAt} /> : <Label color={colors.blueT} lineHeight={18} size={13} text={`${view.place}, gefühlt ${view.feelsLike}`} />}
        </Grow>
        <Icon color={colors.blueT} icon={weatherWidgetIcon(view.kind)} size={36} strokeWidth={1.8} />
      </Row>
      <Gap height={10} />
      <HourStrip colors={colors} grow hours={view.hours} />
    </WidgetShell>
  );
}

/** Now, the rain line and the live clock on the right, where a wide single row has room for it. */
function Bar({ colors, now, view }: { colors: WidgetColors; now: Date; view: WeatherView }) {
  return (
    <WidgetShell background={colors.blue} label="Wetter" link={LINK} paddingHorizontal={18} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.blueT} icon={weatherWidgetIcon(view.kind)} size={32} />
        <Gap width={12} />
        <Label color={colors.blueT} lineHeight={38} size={34} text={view.temperature} weight={700} />
        <Gap width={12} />
        <Grow>
          <Label color={colors.blueT} lineHeight={20} size={15} text={view.rainShort} weight={600} />
          <Label color={colors.blueT} lineHeight={18} size={13} text={`${view.place}, ${view.dayRange}`} />
        </Grow>
        <Gap width={12} />
        <Clock align="right" color={colors.blueT} lineHeight={34} now={now} size={30} />
      </Row>
    </WidgetShell>
  );
}

function Small({ colors, view }: { colors: WidgetColors; view: WeatherView }) {
  return (
    <WidgetShell background={colors.blue} label="Wetter" link={LINK} paddingHorizontal={16} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.blueT} icon={weatherWidgetIcon(view.kind)} size={30} />
        <Gap width={10} />
        <Column>
          <Label color={colors.blueT} lineHeight={32} size={28} text={view.temperature} weight={700} />
          <Label color={colors.blueT} lineHeight={16} size={12} text={view.dayRange} weight={600} />
        </Column>
      </Row>
    </WidgetShell>
  );
}

function Square({ colors, view }: { colors: WidgetColors; view: WeatherView }) {
  return (
    <WidgetShell background={colors.blue} label="Wetter" link={LINK} padding={16} style={{ justifyContent: "space-between" }}>
      <Row style={{ alignItems: "flex-start" }}>
        <Grow>
          <Label color={colors.blueT} lineHeight={18} size={14} text={view.place} weight={600} />
        </Grow>
        <Icon color={colors.blueT} icon={weatherWidgetIcon(view.kind)} size={28} />
      </Row>
      <Column>
        <Label color={colors.blueT} lineHeight={46} size={44} text={view.temperature} weight={700} />
        <Label color={colors.blueT} lineHeight={17} size={13} text={view.rainShort} weight={500} />
        <Label color={colors.blueT} lineHeight={16} size={12} text={view.dayRange} weight={600} />
      </Column>
    </WidgetShell>
  );
}

function Unavailable({ colors }: { colors: WidgetColors }) {
  return (
    <WidgetShell background={colors.blue} label="Wetter" link={LINK} padding={16} style={{ justifyContent: "center" }}>
      <Label color={colors.blueT} lineHeight={20} lines={2} size={15} text="Wetter nicht verfügbar" weight={600} />
    </WidgetShell>
  );
}

/** The Wetter widget: now, the rain sentence, the next hours and four days. */
export const WetterWidget = defineWidget<WetterData>({
  fetch: async ({ now, session }) => {
    const source = await weatherSource(session.userId);
    const result = await loadSource(source);
    return { offline: result.offline, updatedAt: result.updatedAt, view: result.data ? buildWeatherView(result.data, source.place, now) : null };
  },
  link: LINK,
  queryRoots: ["weather"],
  read: async ({ now, session }) => {
    const source = await weatherSource(session.userId);
    const result = source.read();
    return result.data ? { offline: false, updatedAt: result.updatedAt, view: buildWeatherView(result.data, source.place, now) } : null;
  },
  title: "Wetter",
  view: (data, { colors, now }, { height, width }) => {
    if (!data.view) return <Unavailable colors={colors} />;
    const size = widgetSize(width, height);
    if (size === "4x4") return <Large colors={colors} data={data} view={data.view} />;
    if (size === "4x2") return <Medium colors={colors} data={data} view={data.view} />;
    if (size === "4x1") return <Bar colors={colors} now={now} view={data.view} />;
    if (size === "2x2") return <Square colors={colors} view={data.view} />;
    return <Small colors={colors} view={data.view} />;
  }
});
