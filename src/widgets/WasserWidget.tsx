import { widgetSize } from "./layout";
import { buildHealthView, HealthView } from "./models/health";
import { Bar } from "./parts/Bar";
import { Gap, Grow, Icon, Row } from "./parts/blocks";
import { Label } from "./parts/Label";
import { WaterButton } from "./parts/WaterButton";
import { StatusLine, WidgetShell } from "./parts/WidgetShell";
import { loadSource, nutritionDaySource, readSource } from "./sources";
import { WidgetColors } from "./theme";
import { defineWidget } from "./types";

type WasserData = { offline: boolean; updatedAt: number | null; view: HealthView };

const LINK = "health/wasser";

function Strip({ colors, data }: { colors: WidgetColors; data: WasserData }) {
  const { water } = data.view;
  return (
    <WidgetShell background={colors.blue} label="Wasser" link={LINK} paddingHorizontal={16} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.blueT} icon="drop" size={22} />
        <Gap width={10} />
        <Grow>
          <Label color={colors.blueT} lineHeight={24} size={18} text={water.label} weight={700} />
          <Gap height={4} />
          <Bar fill={colors.blueT} percent={water.percent} track={colors.surface} />
        </Grow>
        <Gap width={12} />
        <WaterButton background={colors.surface} color={colors.blueT} compact />
      </Row>
    </WidgetShell>
  );
}

function Square({ colors, data }: { colors: WidgetColors; data: WasserData }) {
  const { water } = data.view;
  return (
    <WidgetShell background={colors.blue} label="Wasser" link={LINK} padding={14}>
      <Row style={{ height: 24 }}>
        <Icon color={colors.blueT} icon="drop" size={18} />
        <Gap width={6} />
        <Grow>
          <Label color={colors.blueT} lineHeight={20} size={15} text="Wasser" weight={600} />
        </Grow>
        {data.offline ? <StatusLine color={colors.blueT} updatedAt={data.updatedAt} /> : null}
      </Row>
      <Gap height={6} />
      <Label color={colors.blueT} lineHeight={30} size={24} text={`${water.percent} %`} weight={700} />
      <Label color={colors.blueT} lineHeight={18} size={13} text={water.label} />
      <Gap height={8} />
      <Bar fill={colors.blueT} percent={water.percent} track={colors.surface} />
      <Grow />
      <WaterButton background={colors.surface} color={colors.blueT} />
    </WidgetShell>
  );
}

function Empty({ colors }: { colors: WidgetColors }) {
  return (
    <WidgetShell background={colors.blue} label="Wasser" link={LINK} padding={16} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.blueT} icon="drop" size={24} />
        <Gap width={12} />
        <Grow>
          <Label color={colors.blueT} lineHeight={20} size={15} text="Wasser" weight={600} />
          <Label color={colors.blueT} lineHeight={18} size={13} text="Öffne die App für den ersten Tag" />
        </Grow>
      </Row>
    </WidgetShell>
  );
}

/** The Wasser widget: how much was drunk today and a button for a glass. */
export const WasserWidget = defineWidget<WasserData | null>({
  fetch: async ({ now, session }) => {
    const result = await loadSource(nutritionDaySource(session.userId, now));
    return result.data ? { offline: result.offline, updatedAt: result.updatedAt, view: buildHealthView(result.data, now) } : null;
  },
  link: LINK,
  queryRoots: ["nutrition"],
  read: ({ now, session }) => {
    const result = readSource(nutritionDaySource(session.userId, now));
    return result.data ? { offline: false, updatedAt: result.updatedAt, view: buildHealthView(result.data, now) } : null;
  },
  title: "Wasser",
  view: (data, { colors }, { height, width }) => {
    if (!data) return <Empty colors={colors} />;
    const size = widgetSize(width, height);
    return size === "2x2" || size === "4x4" ? <Square colors={colors} data={data} /> : <Strip colors={colors} data={data} />;
  }
});
