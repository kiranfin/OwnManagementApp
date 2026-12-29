import { useState } from "react";
import { Pressable, View } from "react-native";
import { openStudy } from "../../hooks/useLecturesSync";
import { LectureConnection, LectureSubject } from "../../types";
import { continueEntry, datedEntries, firstOpenWeek, lectureTotals, lectureWeeks, subjectPath, undatedSubjects } from "../../utils/lectures";
import { BookOpen } from "../ui/icons";
import { NoticePanel } from "../ui/NoticePanel";
import { StateView } from "../ui/StateView";
import { Text } from "../ui/Text";
import { LectureHero } from "./LectureHero";
import { LectureLinkBanner } from "./LectureLinkBanner";
import { LectureStudyNotice } from "./LectureStudyNotice";
import { LectureUndatedList } from "./LectureUndatedList";
import { LectureWeekList } from "./LectureWeekList";
import { openEntry } from "./openEntry";

/** The hero and the weeks. The strip and the list share which weeks are open. */
function Weeks({ now, subjects }: { now: Date; subjects: LectureSubject[] }) {
  const entries = datedEntries(subjects, now);
  const weeks = lectureWeeks(entries, now);
  // Null until the user opened or closed a week, so the default follows the data.
  const [picked, setPicked] = useState<ReadonlySet<number> | null>(null);
  const first = firstOpenWeek(weeks);
  const expanded = picked ?? new Set(first === null ? [] : [first]);

  const toggle = (week: number) => {
    const next = new Set(expanded);
    if (!next.delete(week)) next.add(week);
    setPicked(next);
  };

  // At the start of a semester every date can still lie ahead, there is no week to show yet.
  if (weeks.length === 0) {
    return (
      <Text className="px-1" tone="muted" variant="bodyS">
        Die Vorlesungen dieses Semesters haben noch nicht angefangen.
      </Text>
    );
  }

  return (
    <>
      <LectureHero next={continueEntry(entries)} onContinue={openEntry} onPickWeek={toggle} totals={lectureTotals(entries, now)} weeks={weeks} />
      <LectureWeekList expanded={expanded} onOpenEntry={openEntry} onToggle={toggle} weeks={weeks} />
    </>
  );
}

export function NoDates({ onUniSettings }: { onUniSettings: () => void }) {
  return (
    <View className="gap-1 px-1">
      <Text tone="muted" variant="bodyS">
        Ohne Vorlesungstermine aus C@MPUS zählt die App nichts pro Woche.
      </Text>
      <Pressable accessibilityRole="button" className="min-h-11 justify-center self-start active:opacity-70" onPress={onUniSettings}>
        <Text tone="accent" variant="labelS">
          Uni Einstellungen
        </Text>
      </Pressable>
    </View>
  );
}

type LectureOverviewProps = {
  connection: LectureConnection;
  now: Date;
  onLink: () => void;
  onReconnect: () => void;
  onRetry: () => void;
  onUniSettings: () => void;
  retrying: boolean;
  subjects: LectureSubject[];
};

/** Everything below the header of a connected module. */
export function LectureOverview({ connection, now, onLink, onReconnect, onRetry, onUniSettings, retrying, subjects }: LectureOverviewProps) {
  const unlinked = subjects.filter((subject) => subject.needsLink).length;
  const dated = subjects.some((subject) => subject.slots.length > 0);
  const undated = undatedSubjects(subjects);

  return (
    <>
      <LectureStudyNotice connection={connection} onReconnect={onReconnect} onRetry={onRetry} retrying={retrying} />
      {unlinked > 0 ? <LectureLinkBanner count={unlinked} onLink={onLink} /> : null}

      {!connection.hasProgress ? (
        // Without a reading state every lecture would count as open, so there is no number at all.
        <NoticePanel
          actionLabel="KiranfinStudy öffnen"
          icon={BookOpen}
          message="KiranfinStudy hat noch keinen Lesestand gesendet. Öffne die App einmal."
          onAction={() => void openStudy("")}
          title="Noch kein Lesestand"
        />
      ) : subjects.length === 0 ? (
        <StateView icon={BookOpen} message="In KiranfinStudy gibt es noch keine Fächer." title="Noch keine Vorlesungen" />
      ) : (
        <>
          {dated ? <Weeks now={now} subjects={subjects} /> : <NoDates onUniSettings={onUniSettings} />}
          {undated.length > 0 ? <LectureUndatedList now={now} onOpen={({ subject }) => void openStudy(subjectPath(subject.remoteId))} subjects={undated} /> : null}
        </>
      )}
    </>
  );
}
