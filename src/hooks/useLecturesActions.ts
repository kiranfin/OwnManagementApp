import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ConnectStudyInput, lecturesApi, PinLectureInput, UpdateStudySubjectInput } from "../api/lectures.api";
import { showAlert } from "../store/alert.store";
import { useAuthStore } from "../store/auth.store";
import { LecturesView } from "../types";
import { withSubjectChoice } from "../utils/lectureCache";
import { userErrorMessage } from "../utils/errors";
import { lecturesKey } from "./useLectures";

type SubjectChange = UpdateStudySubjectInput & { id: string };
type PinChange = PinLectureInput & { lectureId: string };

/** Every change of the Vorlesungen module. Each answer is the whole page and goes straight into the cache. */
export function useLecturesActions() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const key = lecturesKey(userId);

  // A read that is still on its way would put the older state back over the answer.
  const write = async (view: LecturesView) => {
    await queryClient.cancelQueries({ queryKey: key });
    queryClient.setQueryData(key, view);
  };
  /** The dates belong to the course of a subject, after a new link they are others. */
  const dropDates = () => queryClient.removeQueries({ queryKey: ["lectures", "dates"] });

  const sync = useMutation<LecturesView, Error, void>({ mutationFn: () => lecturesApi.sync(token), onSuccess: write });

  // The input holds the read key, so nothing of it stays in the cache after the screen is gone.
  const connect = useMutation<LecturesView, Error, ConnectStudyInput>({
    gcTime: 0,
    mutationFn: (input) => lecturesApi.connect(token, input),
    onSuccess: write
  });

  const disconnect = useMutation<LecturesView, Error, void>({
    mutationFn: () => lecturesApi.disconnect(token),
    onError: (error) => showAlert("Verbindung konnte nicht getrennt werden", userErrorMessage(error)),
    onSuccess: async (view) => {
      await write(view);
      dropDates();
    }
  });

  const updateSubject = useMutation<LecturesView, Error, SubjectChange, { previous: LecturesView | undefined }>({
    mutationFn: ({ id, ...input }) => lecturesApi.updateSubject(token, id, input),
    // The chips move at once, the weeks follow with the answer. A failed save puts them back.
    onMutate: async ({ id, ...input }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<LecturesView>(key);
      queryClient.setQueryData<LecturesView>(key, (view) => view && withSubjectChoice(view, id, input));
      return { previous };
    },
    onError: (error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
      showAlert("Fach konnte nicht gespeichert werden", userErrorMessage(error));
    },
    onSuccess: async (view) => {
      await write(view);
      dropDates();
    }
  });

  const pin = useMutation<LecturesView, Error, PinChange>({
    mutationFn: ({ lectureId, ...input }) => lecturesApi.pin(token, lectureId, input),
    onError: (error) => showAlert("Termin konnte nicht geändert werden", userErrorMessage(error)),
    onSuccess: write
  });

  return { connect, disconnect, pin, sync, updateSubject };
}
