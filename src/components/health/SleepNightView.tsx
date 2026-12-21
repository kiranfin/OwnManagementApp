import { View } from "react-native";
import { SleepNight } from "../../types";
import { alarmNote, averageClockMinutes, bedtimeSpread, formatDuration, formatMinuteOfDay, inBedMinutes, isoToClock, minuteOfDay, phoneComparison, regularityLabel } from "../../utils/sleep";
import { Button } from "../ui/Button";
import { Moon } from "../ui/icons";
import { StateView } from "../ui/StateView";
import { Text } from "../ui/Text";
import { SleepHeroCard } from "./SleepHeroCard";
import { SleepOverview } from "./sleepOverview";
import { SleepTimeline } from "./SleepTimeline";

type SleepNightViewProps = {
  onAdd: () => void;
  onCorrect: (night: SleepNight) => void;
  onReset: (night: SleepNight) => void;
  overview: SleepOverview;
  /** The last nights up to the shown one, for the rhythm row. */
  recent: SleepNight[];
  title: string;
};

function Row({ label, last, value }: { label: string; last?: boolean; value: string }) {
  return (
    <View className={`min-h-[48px] flex-row items-center justify-between gap-3 px-4 ${last ? "" : "border-b border-line"}`}>
      <Text tone="soft" variant="bodyS">
        {label}
      </Text>
      <Text tabular variant="labelS">
        {value}
      </Text>
    </View>
  );
}

function TimesCard({ night, onCorrect, onReset }: { night: SleepNight; onCorrect: () => void; onReset: () => void }) {
  const awake = night.awakenings.length > 0 ? `${formatDuration(night.awakeMin)} in ${night.awakenings.length} ${night.awakenings.length === 1 ? "Phase" : "Phasen"}` : "Keine";

  return (
    <View className="overflow-hidden rounded-md border border-line bg-surface">
      <Row label="Eingeschlafen" value={isoToClock(night.bedAt)} />
      <Row label="Aufgewacht" value={isoToClock(night.wakeAt)} />
      <Row label="Im Bett" value={formatDuration(inBedMinutes(night))} />
      <Row label="Kurz wach" last value={awake} />
      <View className="flex-row gap-2 border-t border-line p-3">
        <View className="flex-1">
          <Button block onPress={onCorrect} variant="secondary">
            Zeiten korrigieren
          </Button>
        </View>
        {night.corrected ? (
          <View className="flex-1">
            <Button block onPress={onReset} variant="ghost">
              Zurücksetzen
            </Button>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function BeforeSleepCard({ alarmAt, night }: { alarmAt: number | null; night: SleepNight }) {
  const apps = night.preSleepApps ?? [];
  const note = alarmNote(night.wakeAt, alarmAt);
  if (night.preSleepMin === null && !night.firstApp && !note) return null;

  return (
    <View className="gap-2.5 rounded-md border border-line bg-surface px-4 py-3.5">
      <Text variant="h6">Vor dem Schlafen</Text>
      {night.preSleepMin !== null ? <Text tone="soft" variant="bodyS">{`${formatDuration(night.preSleepMin)} am Handy in der letzten Stunde`}</Text> : null}
      {apps.map((app) => (
        <View className="flex-row justify-between gap-3" key={app.label}>
          <Text className="min-w-0 flex-1" numberOfLines={1} variant="bodyS">
            {app.label}
          </Text>
          <Text tabular tone="muted" variant="bodyS">{`${app.min} min`}</Text>
        </View>
      ))}
      {night.firstApp ? <Text tone="soft" variant="bodyS">{`Erste App am Morgen: ${night.firstApp}`}</Text> : null}
      {note ? <Text tone="soft" variant="bodyS">{`Aufgewacht ${note.charAt(0).toLowerCase()}${note.slice(1)}`}</Text> : null}
    </View>
  );
}

/** One quiet line when the phone's own estimate is kept next to a watch night or the user's times. It never asks anything. */
function CompareRow({ latencyMin, night }: { latencyMin: number; night: SleepNight }) {
  const comparison = phoneComparison(night, latencyMin);
  if (!comparison) return null;
  return (
    <View className="gap-0.5 rounded-md border border-line bg-surface px-4 py-3.5">
      <Text variant="h6">{night.source === "HEALTH_CONNECT" ? "Vergleich mit der Uhr" : "Vergleich mit dem Handy"}</Text>
      <Text tone={comparison.agrees ? "muted" : "soft"} variant="bodyS">
        {comparison.text}
      </Text>
    </View>
  );
}

function RhythmRow({ nights }: { nights: SleepNight[] }) {
  const spread = bedtimeSpread(nights);
  const average = averageClockMinutes(nights.map((entry) => minuteOfDay(entry.bedAt)), true);
  return (
    <View className="flex-row items-center justify-between gap-3 rounded-md border border-line bg-surface px-4 py-3.5">
      <View className="min-w-0 flex-1">
        <Text variant="h6">Rhythmus</Text>
        <Text tone="muted" variant="bodyS">{average === null ? "Ab drei Nächten siehst du hier deine Einschlafzeit." : `Meist gegen ${formatMinuteOfDay(average)} im Bett`}</Text>
      </View>
      <Text tone="soft" variant="labelS">
        {regularityLabel(spread)}
      </Text>
    </View>
  );
}

/** Nacht: the night of the shown day with the hero card, the timeline, the times, the minutes before sleep and the rhythm. */
export function SleepNightView({ onAdd, onCorrect, onReset, overview, recent, title }: SleepNightViewProps) {
  const night = overview.byDay.get(overview.day);
  if (!night) {
    return (
      <StateView
        actionLabel="Nacht eintragen"
        icon={Moon}
        message="An diesem Tag gab es keine Pause am Handy von mindestens drei Stunden, oder die Nacht wurde ignoriert. Du kannst die Zeiten selbst eintragen."
        onAction={onAdd}
        title="Keine Nacht erkannt"
        type="empty"
      />
    );
  }

  return (
    <View className="gap-4">
      <SleepHeroCard goalMin={overview.goalMin} night={night} title={title} />
      <View className="gap-2.5 rounded-md border border-line bg-surface px-4 py-3.5">
        <Text variant="h6">Die Nacht</Text>
        <SleepTimeline alarmAt={overview.day === overview.today ? overview.alarmAt : null} night={night} />
      </View>
      <TimesCard night={night} onCorrect={() => onCorrect(night)} onReset={() => onReset(night)} />
      <CompareRow latencyMin={overview.latencyMin} night={night} />
      <BeforeSleepCard alarmAt={overview.day === overview.today ? overview.alarmAt : null} night={night} />
      <RhythmRow nights={recent} />
    </View>
  );
}
