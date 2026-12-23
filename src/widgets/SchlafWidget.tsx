import { useSleepStore } from "../store/sleep.store";
import { formatDuration } from "../utils/sleep";
import { widgetSize } from "./layout";
import { buildSleepView, SleepWidgetView } from "./models/sleep";
import { Bar } from "./parts/Bar";
import { Column, Gap, Grow, Icon, Inset, Pill, Row } from "./parts/blocks";
import { Label } from "./parts/Label";
import { WeekBars } from "./parts/WeekBars";
import { WidgetShell } from "./parts/WidgetShell";
import { loadSource, nutritionProfileSource, readSource, sleepWeekSource } from "./sources";
import { WidgetColors } from "./theme";
import { defineWidget } from "./types";

type SchlafData = { state: "setup" } | { state: "none" } | { state: "on"; view: SleepWidgetView };
type Props = { colors: WidgetColors; view: SleepWidgetView };

const LINK = "health/schlaf";
const TITLE = "Schlaf";
const DEFAULT_GOAL_MIN = 480;

async function sleepSetUp() {
  await useSleepStore.persist.rehydrate();
  return useSleepStore.getState().setupDone;
}

function Title({ colors, view }: Props) {
  return (
    <Row style={{ height: 24 }}>
      <Icon color={colors.nightT} icon="moon" size={18} />
      <Gap width={6} />
      <Grow>
        <Label color={colors.nightT} lineHeight={20} size={15} text={TITLE} weight={600} />
      </Grow>
      <Label color={colors.nightT} lineHeight={16} size={11} text={view.caption} weight={500} />
    </Row>
  );
}

function Small({ colors, view }: Props) {
  return (
    <WidgetShell background={colors.night} label={`${view.caption}, ${view.asleep} geschlafen`} link={LINK} paddingHorizontal={16} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.nightT} icon="moon" size={22} />
        <Gap width={10} />
        <Grow>
          <Label color={colors.nightT} lineHeight={28} size={22} text={view.asleep} weight={700} />
          <Label color={colors.nightT} lineHeight={18} size={13} text={view.caption} />
        </Grow>
      </Row>
    </WidgetShell>
  );
}

function Strip({ colors, view }: Props) {
  return (
    <WidgetShell background={colors.night} label={`${TITLE}, ${view.asleep}, ${view.goalLine}`} link={LINK} paddingHorizontal={16} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.nightT} icon="moon" size={22} />
        <Gap width={12} />
        <Grow>
          <Row>
            <Label color={colors.nightT} lineHeight={26} size={20} text={view.asleep} weight={700} />
            <Gap width={6} />
            <Label color={colors.nightT} lineHeight={18} size={13} text={view.goalLine} />
          </Row>
          <Gap height={5} />
          <Bar fill={colors.nightT} percent={view.share} track={colors.surface} />
          <Gap height={4} />
          <Row style={{ width: "match_parent" }}>
            <Grow>
              <Label color={colors.nightT} lineHeight={16} size={12} text={view.caption} weight={600} />
            </Grow>
            <Label color={colors.nightT} lineHeight={16} size={12} text={view.times} />
          </Row>
        </Grow>
      </Row>
    </WidgetShell>
  );
}

function Square({ colors, view }: Props) {
  return (
    <WidgetShell background={colors.night} label={`${TITLE}, ${view.asleep}, ${view.goalLine}`} link={LINK} padding={14}>
      <Title colors={colors} view={view} />
      <Gap height={8} />
      <Label color={colors.nightT} lineHeight={32} size={26} text={view.asleep} weight={700} />
      <Label color={colors.nightT} lineHeight={18} size={13} text={view.goalLine} />
      <Grow />
      <Bar fill={colors.nightT} percent={view.share} track={colors.surface} />
      <Gap height={6} />
      <Label color={colors.nightT} lineHeight={16} size={12} text={view.times} weight={600} />
    </WidgetShell>
  );
}

function Wide({ colors, view }: Props) {
  return (
    <WidgetShell background={colors.night} label={`${TITLE}, ${view.asleep}, ${view.goalLine}`} link={LINK} padding={16}>
      <Title colors={colors} view={view} />
      <Gap height={8} />
      <Row style={{ alignItems: "flex-end", flex: 1, width: "match_parent" }}>
        <Column style={{ flex: 1 }}>
          <Grow />
          <Row>
            <Label color={colors.nightT} lineHeight={34} size={28} text={view.asleep} weight={700} />
            <Gap width={8} />
            <Pill background={colors.surface} color={colors.nightT} text={view.percent} />
          </Row>
          <Label color={colors.nightT} lineHeight={18} size={13} text={view.goalLine} />
          <Gap height={8} />
          <Bar fill={colors.nightT} percent={view.share} track={colors.surface} />
        </Column>
        <Gap width={18} />
        <Column style={{ flex: 1 }}>
          <Label color={colors.nightT} lineHeight={16} size={11} text={`7 Nächte, Ziel ${formatDuration(view.weekGoal)}`} weight={600} />
          <Gap height={6} />
          <WeekBars currentColor={colors.nightT} days={view.week} goal={view.weekGoal} height={48} labelColor={colors.nightT} labels="letter" reachedColor={colors.nightT} restColor={colors.surface} />
        </Column>
      </Row>
    </WidgetShell>
  );
}

function Stat({ colors, label, value }: { colors: WidgetColors; label: string; value: string }) {
  return (
    <Column style={{ flex: 1 }}>
      <Label color={colors.nightT} lineHeight={16} size={12} text={label} weight={500} />
      <Label color={colors.nightT} lineHeight={20} size={15} text={value} weight={700} />
    </Column>
  );
}

function Large({ colors, view }: Props) {
  return (
    <WidgetShell background={colors.night} label={`${TITLE}, ${view.asleep}, ${view.goalLine}`} link={LINK} padding={16}>
      <Title colors={colors} view={view} />
      <Gap height={12} />
      <Row style={{ alignItems: "flex-end" }}>
        <Label color={colors.nightT} lineHeight={38} size={32} text={view.asleep} weight={700} />
        <Gap width={8} />
        <Pill background={colors.surface} color={colors.nightT} text={view.percent} />
      </Row>
      <Label color={colors.nightT} lineHeight={20} size={14} text={view.goalLine} />
      <Gap height={8} />
      <Bar fill={colors.nightT} percent={view.share} track={colors.surface} />
      <Gap height={12} />
      <Row style={{ width: "match_parent" }}>
        <Stat colors={colors} label="Im Bett" value={view.times} />
        <Stat colors={colors} label="Wach" value={view.awake} />
      </Row>
      <Gap height={12} />
      <Inset background={colors.surface} style={{ flexDirection: "column", padding: 12, width: "match_parent" }}>
        <Row style={{ width: "match_parent" }}>
          <Grow>
            <Label color={colors.ink} lineHeight={18} size={14} text="Letzte 7 Nächte" weight={600} />
          </Grow>
          {view.average ? <Label color={colors.muted} lineHeight={16} size={12} text={view.average} /> : null}
        </Row>
        <Gap height={8} />
        <WeekBars currentColor={colors.ink} days={view.week} goal={view.weekGoal} height={64} labelColor={colors.muted} labels="short" reachedColor={colors.nightT} restColor={colors.night} />
      </Inset>
      <Grow />
      <Row>
        <Icon color={colors.nightT} icon="bed" size={16} />
        <Gap width={6} />
        <Label color={colors.nightT} lineHeight={18} size={13} text={view.rhythm} weight={600} />
      </Row>
    </WidgetShell>
  );
}

function Message({ button, colors, text }: { button?: string; colors: WidgetColors; text: string }) {
  return (
    <WidgetShell background={colors.night} label={`${TITLE}, ${text}`} link={LINK} padding={16} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.nightT} icon="moon" size={22} />
        <Gap width={10} />
        <Grow>
          <Label color={colors.nightT} lineHeight={20} size={15} text={TITLE} weight={600} />
          <Label color={colors.nightT} lineHeight={18} lines={2} size={13} text={text} />
        </Grow>
        {button ? <Pill background={colors.surface} color={colors.nightT} size={13} text={button} /> : null}
      </Row>
    </WidgetShell>
  );
}

/**
 * The Schlaf widget: the latest night against the goal and, in the bigger sizes, the last seven nights. The app works the
 * nights out (the widget cannot read the usage log), so the widget shows the newest one the app has saved. A tap opens Schlaf.
 */
export const SchlafWidget = defineWidget<SchlafData>({
  fetch: async ({ now, session }) => {
    if (!(await sleepSetUp())) return { state: "setup" };
    const [profile, nights] = await Promise.all([loadSource(nutritionProfileSource(session.userId)), loadSource(sleepWeekSource(session.userId, now))]);
    const view = buildSleepView(nights.data ?? [], profile.data?.profile.sleepGoalMin ?? DEFAULT_GOAL_MIN, now);
    return view ? { state: "on", view } : { state: "none" };
  },
  link: LINK,
  queryRoots: ["nutrition"],
  read: async ({ now, session }) => {
    if (!(await sleepSetUp())) return { state: "setup" };
    const nights = readSource(sleepWeekSource(session.userId, now)).data;
    if (!nights) return null;
    const goal = readSource(nutritionProfileSource(session.userId)).data?.profile.sleepGoalMin ?? DEFAULT_GOAL_MIN;
    const view = buildSleepView(nights, goal, now);
    return view ? { state: "on", view } : { state: "none" };
  },
  title: TITLE,
  view: (data, { colors }, { height, width }) => {
    if (data.state === "setup") return <Message button="Einrichten" colors={colors} text="Öffne die App und richte den Schlaf ein." />;
    if (data.state === "none") return <Message colors={colors} text="Noch keine Nacht erkannt. Öffne die App." />;
    const size = widgetSize(width, height);
    if (size === "2x1") return <Small colors={colors} view={data.view} />;
    if (size === "4x1") return <Strip colors={colors} view={data.view} />;
    if (size === "2x2") return <Square colors={colors} view={data.view} />;
    if (size === "4x2") return <Wide colors={colors} view={data.view} />;
    return <Large colors={colors} view={data.view} />;
  }
});
