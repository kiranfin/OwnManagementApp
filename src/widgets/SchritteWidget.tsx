import { hasBackgroundRead, readDayActivity } from "../health/healthConnect";
import { readStepsReadTime } from "../health/stepsReadTime";
import { notifyStepGoalOnce } from "../notifications/stepGoalNotice";
import { useHealthConnectStore } from "../store/healthConnect.store";
import { formatSteps } from "../utils/steps";
import { todayDay } from "../utils/nutritionDay";
import { widgetSize } from "./layout";
import { buildStepsView, standLabel, StepsWidgetView } from "./models/steps";
import { Bar } from "./parts/Bar";
import { Column, Gap, Grow, Icon, Inset, Pill, Row } from "./parts/blocks";
import { Label } from "./parts/Label";
import { StepsRing } from "./parts/StepsParts";
import { WeekBars } from "./parts/WeekBars";
import { WidgetShell } from "./parts/WidgetShell";
import { loadSource, nutritionDaySource, readSource, stepsWeekSource } from "./sources";
import { WidgetColors } from "./theme";
import { defineWidget } from "./types";

type SchritteData = { state: "off" } | { state: "on"; view: StepsWidgetView };
type Props = { colors: WidgetColors; view: StepsWidgetView };

const LINK = "health/schritte";
const TITLE = "Schritte";

/** Steps of today straight from Health Connect, null when the widget may not read in the background. */
async function readLiveSteps(day: string) {
  try {
    if (!(await hasBackgroundRead())) return null;
    return (await readDayActivity(day)).steps;
  } catch (error) {
    // The backend number is shown instead, so a failed read only makes the widget less fresh.
    console.warn("Schritte konnten im Widget nicht gelesen werden", error);
    return null;
  }
}

async function stepsSwitchedOn() {
  await useHealthConnectStore.persist.rehydrate();
  return useHealthConnectStore.getState().activity;
}

function Title({ colors, title, view }: Props & { title: string }) {
  const stand = standLabel(view.readAt);
  return (
    <Row style={{ height: 24 }}>
      <Icon color={colors.greenT} icon="footprints" size={18} />
      <Gap width={6} />
      <Grow>
        <Label color={colors.greenT} lineHeight={20} size={15} text={title} weight={600} />
      </Grow>
      {stand ? <Label color={colors.greenT} lineHeight={16} size={11} text={stand} weight={500} /> : null}
    </Row>
  );
}

function Small({ colors, view }: Props) {
  const caption = view.reached ? "Ziel geschafft" : view.stepsCount === 0 ? "Schritte bisher" : "Schritte";
  return (
    <WidgetShell background={colors.green} label={`${view.steps} ${caption}`} link={LINK} paddingHorizontal={16} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.greenT} icon="footprints" size={22} />
        <Gap width={10} />
        <Grow>
          <Label color={colors.greenT} lineHeight={28} size={22} text={view.steps} weight={700} />
          <Label color={colors.greenT} lineHeight={18} size={13} text={caption} />
        </Grow>
      </Row>
    </WidgetShell>
  );
}

function Strip({ colors, view }: Props) {
  const stand = standLabel(view.readAt);
  return (
    <WidgetShell background={colors.green} label={`${TITLE}, ${view.steps} ${view.goalLine}`} link={LINK} paddingHorizontal={16} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.greenT} icon="footprints" size={22} />
        <Gap width={12} />
        <Grow>
          <Row>
            <Label color={colors.greenT} lineHeight={26} size={20} text={view.steps} weight={700} />
            <Gap width={6} />
            <Label color={colors.greenT} lineHeight={18} size={13} text={view.goalLine} />
          </Row>
          <Gap height={5} />
          <Bar fill={colors.greenT} percent={view.share} track={colors.surface} />
          <Gap height={4} />
          <Row style={{ width: "match_parent" }}>
            <Grow>
              <Label color={colors.greenT} lineHeight={16} size={12} text={view.stale ? (stand ?? "Noch nicht gelesen") : view.percent} weight={600} />
            </Grow>
            <Label color={colors.greenT} lineHeight={16} size={12} text={view.stale ? "App öffnen" : view.km} />
          </Row>
        </Grow>
      </Row>
    </WidgetShell>
  );
}

function Square({ colors, view }: Props) {
  return (
    <WidgetShell background={colors.green} label={`${TITLE}, ${view.steps} ${view.goalLine}`} link={LINK} padding={14}>
      <Title colors={colors} title={view.reached ? "Geschafft" : TITLE} view={view} />
      <Gap height={8} />
      <Row>
        <StepsRing color={colors.greenT} percent={view.share} size={52} stroke={7} track={colors.surface} />
        <Gap width={10} />
        <Column>
          <Label color={colors.greenT} lineHeight={20} size={15} text={view.percent} weight={700} />
          <Label color={colors.greenT} lineHeight={18} size={13} text={view.km} />
        </Column>
      </Row>
      <Grow />
      <Label color={colors.greenT} lineHeight={32} size={26} text={view.steps} weight={700} />
      <Label color={colors.greenT} lineHeight={18} size={13} text={`von ${formatSteps(view.weekGoal)}`} />
    </WidgetShell>
  );
}

function Wide({ colors, view }: Props) {
  return (
    <WidgetShell background={colors.green} label={`${TITLE}, ${view.steps} ${view.goalLine}`} link={LINK} padding={16}>
      <Title colors={colors} title={TITLE} view={view} />
      <Gap height={8} />
      <Row style={{ alignItems: "flex-end", flex: 1, width: "match_parent" }}>
        <Column style={{ flex: 1 }}>
          <Grow />
          <Row>
            <Label color={colors.greenT} lineHeight={34} size={28} text={view.steps} weight={700} />
            <Gap width={8} />
            <Pill background={colors.surface} color={colors.greenT} text={view.percent} />
          </Row>
          <Label color={colors.greenT} lineHeight={18} size={13} text={view.goalLine} />
          <Gap height={8} />
          <Bar fill={colors.greenT} percent={view.share} track={colors.surface} />
        </Column>
        <Gap width={18} />
        <Column style={{ flex: 1 }}>
          <Label color={colors.greenT} lineHeight={16} size={11} text={`7 Tage, Ziel ${formatSteps(view.weekGoal)}`} weight={600} />
          <Gap height={6} />
          <WeekBars currentColor={colors.greenT} days={view.week} goal={view.weekGoal} height={48} labelColor={colors.greenT} labels="letter" reachedColor={colors.greenT} restColor={colors.surface} />
        </Column>
      </Row>
    </WidgetShell>
  );
}

function Stat({ colors, label, value }: { colors: WidgetColors; label: string; value: string }) {
  return (
    <Column style={{ flex: 1 }}>
      <Label color={colors.greenT} lineHeight={16} size={12} text={label} weight={500} />
      <Label color={colors.greenT} lineHeight={20} size={15} text={value} weight={700} />
    </Column>
  );
}

function Large({ colors, view }: Props) {
  return (
    <WidgetShell background={colors.green} label={`${TITLE}, ${view.steps} ${view.goalLine}`} link={LINK} padding={16}>
      <Title colors={colors} title={TITLE} view={view} />
      <Gap height={12} />
      <Row>
        <StepsRing color={colors.greenT} percent={view.share} size={88} stroke={10} track={colors.surface} />
        <Gap width={16} />
        <Column style={{ flex: 1 }}>
          <Label color={colors.greenT} lineHeight={38} size={32} text={view.steps} weight={700} />
          <Label color={colors.greenT} lineHeight={20} size={14} text={view.goalLine} />
          <Label color={colors.greenT} lineHeight={18} size={13} text={view.percent} weight={600} />
        </Column>
      </Row>
      <Gap height={12} />
      <Row style={{ width: "match_parent" }}>
        <Stat colors={colors} label="Strecke" value={view.km} />
        <Stat colors={colors} label="Aktiv" value={view.activeKcal} />
        <Stat colors={colors} label={view.rest.label} value={view.rest.value} />
      </Row>
      <Gap height={12} />
      <Inset background={colors.surface} style={{ flexDirection: "column", padding: 12, width: "match_parent" }}>
        <Row style={{ width: "match_parent" }}>
          <Grow>
            <Label color={colors.ink} lineHeight={18} size={14} text="Letzte 7 Tage" weight={600} />
          </Grow>
          <Label color={colors.muted} lineHeight={16} size={12} text={view.average} />
        </Row>
        <Gap height={8} />
        <WeekBars currentColor={colors.ink} days={view.week} goal={view.weekGoal} height={64} labelColor={colors.muted} labels="short" reachedColor={colors.greenT} restColor={colors.green} />
      </Inset>
      <Grow />
      {view.streak ? (
        <Row>
          <Icon color={colors.greenT} icon="check" size={16} strokeWidth={3} />
          <Gap width={6} />
          <Label color={colors.greenT} lineHeight={18} size={13} text={view.streak} weight={600} />
        </Row>
      ) : null}
    </WidgetShell>
  );
}

function Message({ colors, text, button }: { button?: string; colors: WidgetColors; text: string }) {
  return (
    <WidgetShell background={colors.green} label={`${TITLE}, ${text}`} link={LINK} padding={16} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.greenT} icon="footprints" size={22} />
        <Gap width={10} />
        <Grow>
          <Label color={colors.greenT} lineHeight={20} size={15} text={TITLE} weight={600} />
          <Label color={colors.greenT} lineHeight={18} lines={2} size={13} text={text} />
        </Grow>
        {button ? <Pill background={colors.surface} color={colors.greenT} size={13} text={button} /> : null}
      </Row>
    </WidgetShell>
  );
}

/** The Schritte widget: today's steps against the goal and, in the bigger sizes, the last seven days. A tap opens Schritte. */
export const SchritteWidget = defineWidget<SchritteData | null>({
  fetch: async ({ now, session }) => {
    if (!(await stepsSwitchedOn())) return { state: "off" };
    const today = todayDay(now);
    const [day, week, liveSteps, readTime] = await Promise.all([
      loadSource(nutritionDaySource(session.userId, now)),
      loadSource(stepsWeekSource(session.userId, now)),
      readLiveSteps(today),
      readStepsReadTime()
    ]);
    if (!day.data) return null;
    if (liveSteps !== null) await notifyStepGoalOnce(day.data.goal, liveSteps, today);
    return { state: "on", view: buildStepsView({ day: day.data, liveSteps, now, range: week.data ?? [], readTime }) };
  },
  link: LINK,
  queryRoots: ["nutrition"],
  read: async ({ now, session }) => {
    if (!(await stepsSwitchedOn())) return { state: "off" };
    const day = readSource(nutritionDaySource(session.userId, now)).data;
    if (!day) return null;
    const week = readSource(stepsWeekSource(session.userId, now)).data ?? [];
    return { state: "on", view: buildStepsView({ day, liveSteps: null, now, range: week, readTime: await readStepsReadTime() }) };
  },
  title: TITLE,
  view: (data, { colors }, { height, width }) => {
    if (!data) return <Message colors={colors} text="Öffne die App für den ersten Tag" />;
    if (data.state === "off") return <Message button="Verbinden" colors={colors} text="Health Connect ist noch nicht verbunden." />;
    const size = widgetSize(width, height);
    if (size === "2x1") return <Small colors={colors} view={data.view} />;
    if (size === "4x1") return <Strip colors={colors} view={data.view} />;
    if (size === "2x2") return <Square colors={colors} view={data.view} />;
    if (size === "4x2") return <Wide colors={colors} view={data.view} />;
    return <Large colors={colors} view={data.view} />;
  }
});
