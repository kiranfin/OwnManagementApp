import { widgetSize } from "./layout";
import { buildHealthView, HealthView } from "./models/health";
import { Bar } from "./parts/Bar";
import { Column, Gap, Grow, Icon, Inset, Row } from "./parts/blocks";
import { Label } from "./parts/Label";
import { WaterButton } from "./parts/WaterButton";
import { StatusLine, WidgetShell } from "./parts/WidgetShell";
import { loadSource, nutritionDaySource, readSource } from "./sources";
import { WidgetColors } from "./theme";
import { defineWidget } from "./types";

type HealthData = { offline: boolean; updatedAt: number | null; view: HealthView };

const LINK = "health";
function Title({ colors, data }: { colors: WidgetColors; data: HealthData }) {
  return (
    <Row style={{ height: 24 }}>
      <Icon color={colors.redT} icon="flame" size={18} />
      <Gap width={6} />
      <Grow>
        <Label color={colors.redT} lineHeight={20} size={15} text="Health" weight={600} />
      </Grow>
      {data.offline ? <StatusLine color={colors.redT} updatedAt={data.updatedAt} /> : data.view.missing ? <Label color={colors.redT} lineHeight={18} size={13} text={data.view.missing} /> : null}
    </Row>
  );
}

function WaterInset({ colors, view }: { colors: WidgetColors; view: HealthView }) {
  return (
    <Inset background={colors.surface} radius={16} style={{ paddingHorizontal: 12, paddingVertical: 8 }}>
      <Row>
        <Icon color={colors.blueT} icon="drop" size={20} />
        <Gap width={8} />
        <Grow>
          <Label color={colors.muted} lineHeight={16} size={12} text="Wasser" />
          <Label color={colors.ink} lineHeight={20} size={15} text={view.water.label} weight={600} />
        </Grow>
        <WaterButton background={colors.blue} color={colors.blueT} compact />
      </Row>
    </Inset>
  );
}

function Full({ colors, data }: { colors: WidgetColors; data: HealthData }) {
  const { view } = data;
  return (
    <WidgetShell background={colors.red} label="Health" link={LINK} padding={16}>
      <Title colors={colors} data={data} />
      <Gap height={6} />
      <Label color={colors.redT} lineHeight={34} size={28} text={view.summary} weight={700} />
      <Gap height={6} />
      <Bar fill={view.over ? colors.bad : colors.redT} percent={view.eatenPercent} track={colors.surface} />
      <Gap height={4} />
      <Label color={colors.redT} lineHeight={18} size={13} text={view.detail} />
      <Grow />
      <WaterInset colors={colors} view={view} />
    </WidgetShell>
  );
}

function Strip({ colors, data }: { colors: WidgetColors; data: HealthData }) {
  const { view } = data;
  return (
    <WidgetShell background={colors.red} label="Health" link={LINK} paddingHorizontal={16} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.redT} icon="flame" size={22} />
        <Gap width={10} />
        <Grow>
          <Label color={colors.redT} lineHeight={24} size={18} text={view.summary} weight={700} />
          <Label color={colors.redT} lineHeight={18} size={13} text={`Wasser ${view.water.label}`} />
        </Grow>
        <WaterButton background={colors.surface} color={colors.blueT} compact />
      </Row>
    </WidgetShell>
  );
}

function Square({ colors, data }: { colors: WidgetColors; data: HealthData }) {
  const { view } = data;
  return (
    <WidgetShell background={colors.red} label="Health" link={LINK} padding={14}>
      <Title colors={colors} data={data} />
      <Gap height={4} />
      <Label color={colors.redT} lineHeight={26} size={21} text={view.summary} weight={700} />
      <Gap height={6} />
      <Bar fill={view.over ? colors.bad : colors.redT} percent={view.eatenPercent} track={colors.surface} />
      <Grow />
      <Column style={{ width: "match_parent" }}>
        <Label color={colors.redT} lineHeight={18} size={13} text={`Wasser ${view.water.label}`} />
        <Gap height={6} />
        <WaterButton background={colors.surface} color={colors.blueT} compact />
      </Column>
    </WidgetShell>
  );
}

function Empty({ colors }: { colors: WidgetColors }) {
  return (
    <WidgetShell background={colors.red} label="Health" link={LINK} padding={16} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.redT} icon="flame" size={24} />
        <Gap width={12} />
        <Grow>
          <Label color={colors.redT} lineHeight={20} size={15} text="Health" weight={600} />
          <Label color={colors.redT} lineHeight={18} size={13} text="Öffne die App für den ersten Tag" />
        </Grow>
      </Row>
    </WidgetShell>
  );
}

/** The Health widget: calories left today with a bar, and water with a button for a glass. */
export const HealthWidget = defineWidget<HealthData | null>({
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
  title: "Health",
  view: (data, { colors }, { height, width }) => {
    if (!data) return <Empty colors={colors} />;
    const size = widgetSize(width, height);
    if (size === "4x1" || size === "2x1") return <Strip colors={colors} data={data} />;
    if (size === "2x2") return <Square colors={colors} data={data} />;
    return <Full colors={colors} data={data} />;
  }
});
