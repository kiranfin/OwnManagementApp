import { openStudy } from "../../hooks/useLecturesSync";
import { showToast } from "../../store/toast.store";
import { lecturePath, LectureEntry } from "../../utils/lectures";

/** A tap on a lecture date: opens it in KiranfinStudy, or says why there is nothing to open yet. */
export function openEntry({ slot, state }: LectureEntry) {
  if (state === "missing") showToast({ text: "Noch nicht in Study" });
  else if (!slot.lecture) showToast({ text: "Die Vorlesung kommt noch" });
  else void openStudy(lecturePath(slot.lecture.remoteId));
}
