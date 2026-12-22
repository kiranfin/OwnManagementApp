import { useState } from "react";
import { Screen } from "../../components/layout/Screen";
import { LectureDateList } from "../../components/lectures/LectureDateList";
import { LectureDateSheet } from "../../components/lectures/LectureDateSheet";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { useLectureDates, useLectures } from "../../hooks/useLectures";
import { useLecturesActions } from "../../hooks/useLecturesActions";
import { placedLectures } from "../../utils/lectures";

type LecturesDatesScreenProps = { navigation: { goBack(): void }; route: { params: { subjectId: string } } };

/** "Termine prüfen": every lecture of a subject with its date, and moving it when the order does not fit. */
export function LecturesDatesScreen({ navigation, route }: LecturesDatesScreenProps) {
  const { subjectId } = route.params;
  const lectures = useLectures();
  const dates = useLectureDates(subjectId);
  const { pin } = useLecturesActions();
  const [openId, setOpenId] = useState<string | null>(null);

  if (lectures.isPending || dates.isPending) return <StateView title="Termine werden geladen" type="loading" />;
  if (!lectures.data || !dates.data) {
    const error = lectures.error ?? dates.error;
    return <StateView actionLabel="Erneut versuchen" message={error?.message} onAction={() => void Promise.all([lectures.refetch(), dates.refetch()])} title="Termine konnten nicht geladen werden" type="error" />;
  }

  const subject = lectures.data.subjects.find((entry) => entry.id === subjectId);
  const placed = subject ? placedLectures(subject) : [];
  const selected = placed.find((entry) => entry.lecture.id === openId);
  const failedQuery = [lectures, dates].find((query) => query.isError);

  return (
    <Screen>
      <ScreenHeader
        onBack={navigation.goBack}
        subtitle={`${placed.length === 1 ? "1 Vorlesung" : `${placed.length} Vorlesungen`}, der Reihe nach verteilt`}
        title={subject?.course ? `Termine ${subject.course.abbreviation}` : "Termine"}
      />
      {failedQuery ? <StaleNotice query={failedQuery} /> : null}

      {subject?.mode === "DATES" ? (
        <LectureDateList lectures={placed} onSelect={setOpenId} />
      ) : (
        <StateView message="Dieses Fach wird ohne Wochen gezählt, es gibt nichts zu verschieben." title="Keine Termine" />
      )}

      {selected ? (
        <LectureDateSheet
          dates={dates.data}
          key={selected.lecture.id}
          onClose={() => setOpenId(null)}
          onPin={(choice) => pin.mutate({ lectureId: selected.lecture.id, ...choice })}
          placed={selected}
          saving={pin.isPending}
        />
      ) : null}
    </Screen>
  );
}
