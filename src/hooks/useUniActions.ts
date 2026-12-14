import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";
import { AssignUniLinksInput, CreateUniCourseInput, CreateUniExamInput, UpdateUniCourseInput, UpdateUniEventInput, UpdateUniSettingsInput, uniApi } from "../api/uni.api";
import { useAuthStore } from "../store/auth.store";
import { UniCourse, UniEvent, UniFeedStatus, UniIliasLink, UniSettings, UniSource } from "../types";
import { upsertFeed } from "../utils/uni";

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Fehler";
}

/**
 * Every change of the Uni module. Answers go into the cache, so no list is reloaded. Anything a sync or an assignment
 * can change elsewhere (dates, deadline todos, Heute) is marked stale at once.
 */
export function useUniActions() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const key = (name: string) => ["uni", name, userId];

  /** After new data arrived from the university: everything built from it is stale. */
  const refreshData = () => {
    void queryClient.invalidateQueries({ queryKey: ["uni", "courses"] });
    void queryClient.invalidateQueries({ queryKey: ["uni", "events"] });
    void queryClient.invalidateQueries({ queryKey: ["uni", "links"] });
    void queryClient.invalidateQueries({ queryKey: ["uni", "today"] });
    void queryClient.invalidateQueries({ queryKey: ["todos"] });
    void queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
  };

  const saveFeed = useMutation<UniFeedStatus, Error, { source: UniSource; url: string }>({
    mutationFn: ({ source, url }) => uniApi.saveFeed(token, source, url),
    onSuccess: (feed) => {
      queryClient.setQueryData<UniFeedStatus[]>(key("feeds"), (current) => upsertFeed(current ?? [], feed));
      refreshData();
    }
  });

  const removeFeed = useMutation<{ success: true }, Error, UniSource>({
    mutationFn: (source) => uniApi.removeFeed(token, source),
    onError: (error) => Alert.alert("Link konnte nicht entfernt werden", errorMessage(error)),
    onSuccess: (_result, source) => queryClient.setQueryData<UniFeedStatus[]>(key("feeds"), (current) => current?.filter((feed) => feed.source !== source))
  });

  const syncNow = useMutation<UniFeedStatus[], Error, void>({
    mutationFn: () => uniApi.syncNow(token),
    onError: (error) => Alert.alert("Synchronisieren nicht möglich", errorMessage(error)),
    onSuccess: (feeds) => {
      queryClient.setQueryData(key("feeds"), feeds);
      refreshData();
    }
  });

  const updateSettings = useMutation<UniSettings, Error, UpdateUniSettingsInput, { previous: UniSettings | undefined }>({
    mutationFn: (input) => uniApi.updateSettings(token, input),
    // The switches move at once, a failed save puts them back.
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: key("settings") });
      const previous = queryClient.getQueryData<UniSettings>(key("settings"));
      queryClient.setQueryData<UniSettings>(key("settings"), (current) => current && { ...current, ...input });
      return { previous };
    },
    onError: (error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(key("settings"), context.previous);
      Alert.alert("Einstellung konnte nicht gespeichert werden", errorMessage(error));
    },
    onSuccess: (settings) => queryClient.setQueryData(key("settings"), settings)
  });

  const assignLinks = useMutation<UniIliasLink[], Error, AssignUniLinksInput>({
    mutationFn: (input) => uniApi.assignLinks(token, input),
    onError: (error) => Alert.alert("Zuordnung konnte nicht gespeichert werden", errorMessage(error)),
    onSuccess: (links) => {
      queryClient.setQueryData(key("links"), links);
      // The todos of those objects moved to another course, so courses, Heute and the todo list changed too.
      void queryClient.invalidateQueries({ queryKey: ["uni", "courses"] });
      void queryClient.invalidateQueries({ queryKey: ["uni", "today"] });
      void queryClient.invalidateQueries({ queryKey: ["todos"] });
    }
  });

  // The changed course goes into the list at once. Todos and Heute show its abbreviation and color, so they are stale too.
  const updateCourse = useMutation<UniCourse, Error, { id: string } & UpdateUniCourseInput>({
    mutationFn: ({ id, ...input }) => uniApi.updateCourse(token, id, input),
    onError: (error) => Alert.alert("Fach konnte nicht gespeichert werden", errorMessage(error)),
    onSuccess: (course) => {
      queryClient.setQueryData<UniCourse[]>(key("courses"), (current) => current?.map((entry) => (entry.id === course.id ? course : entry)));
      void queryClient.invalidateQueries({ queryKey: ["uni", "events"] });
      void queryClient.invalidateQueries({ queryKey: ["uni", "today"] });
    }
  });

  const createCourse = useMutation<UniCourse, Error, CreateUniCourseInput>({
    mutationFn: (input) => uniApi.createCourse(token, input),
    onError: (error) => Alert.alert("Fach konnte nicht angelegt werden", errorMessage(error)),
    // A deleted course with the same title comes back under its old id, so an entry of that id is replaced.
    onSuccess: (course) => {
      queryClient.setQueryData<UniCourse[]>(key("courses"), (current) => (current ? [...current.filter((entry) => entry.id !== course.id), course] : current));
      void queryClient.invalidateQueries({ queryKey: ["uni", "events"] });
      void queryClient.invalidateQueries({ queryKey: ["uni", "today"] });
    }
  });

  // The course comes back with its new exam: it goes into the list, Heute and the week may show it too.
  const addExam = useMutation<UniCourse, Error, { courseId: string } & CreateUniExamInput>({
    mutationFn: ({ courseId, ...input }) => uniApi.addExam(token, courseId, input),
    onError: (error) => Alert.alert("Prüfung konnte nicht angelegt werden", errorMessage(error)),
    onSuccess: (course) => {
      queryClient.setQueryData<UniCourse[]>(key("courses"), (current) => current?.map((entry) => (entry.id === course.id ? course : entry)));
      void queryClient.invalidateQueries({ queryKey: ["uni", "events"] });
      void queryClient.invalidateQueries({ queryKey: ["uni", "today"] });
    }
  });

  // The course leaves the list. Its ILIAS objects wait for a course again and its todos lose the course.
  const removeCourse = useMutation<{ success: true }, Error, string>({
    mutationFn: (id) => uniApi.removeCourse(token, id),
    onError: (error) => Alert.alert("Fach konnte nicht gelöscht werden", errorMessage(error)),
    onSuccess: (_result, id) => {
      queryClient.setQueryData<UniCourse[]>(key("courses"), (current) => current?.filter((entry) => entry.id !== id));
      void queryClient.invalidateQueries({ queryKey: ["uni", "events"] });
      void queryClient.invalidateQueries({ queryKey: ["uni", "links"] });
      void queryClient.invalidateQueries({ queryKey: ["uni", "today"] });
      void queryClient.invalidateQueries({ queryKey: ["todos"] });
    }
  });

  // The merged course leaves the list and its dates, objects and submissions now belong to the other one.
  const mergeCourse = useMutation<UniCourse, Error, { id: string; intoId: string }>({
    mutationFn: ({ id, intoId }) => uniApi.mergeCourse(token, id, intoId),
    onError: (error) => Alert.alert("Fächer konnten nicht zusammengeführt werden", errorMessage(error)),
    onSuccess: (course, { id }) => {
      queryClient.setQueryData<UniCourse[]>(key("courses"), (current) => current?.filter((entry) => entry.id !== id).map((entry) => (entry.id === course.id ? course : entry)));
      void queryClient.invalidateQueries({ queryKey: ["uni", "events"] });
      void queryClient.invalidateQueries({ queryKey: ["uni", "links"] });
      void queryClient.invalidateQueries({ queryKey: ["uni", "today"] });
      void queryClient.invalidateQueries({ queryKey: ["todos"] });
    }
  });

  // An exam candidate that was taken over or hidden changes the exam of its course and the dates of its week.
  const updateEvent = useMutation<UniEvent, Error, { id: string } & UpdateUniEventInput>({
    mutationFn: ({ id, ...input }) => uniApi.updateEvent(token, id, input),
    onError: (error) => Alert.alert("Termin konnte nicht gespeichert werden", errorMessage(error)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["uni", "courses"] });
      void queryClient.invalidateQueries({ queryKey: ["uni", "events"] });
      void queryClient.invalidateQueries({ queryKey: ["uni", "today"] });
    }
  });

  return { addExam, assignLinks, createCourse, mergeCourse, removeCourse, removeFeed, saveFeed, syncNow, updateCourse, updateEvent, updateSettings };
}
