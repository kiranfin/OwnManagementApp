import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert } from "react-native";
import { todosApi } from "../../api/todos.api";
import { Screen } from "../../components/layout/Screen";
import { Field } from "../../components/ui/Field";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { useAuthStore } from "../../store/auth.store";
import { Todo } from "../../types";

function toDateInput(value: string | null) {
  return value ? value.slice(0, 10) : "";
}

function toTimeInput(value: string | null, fallback: string) {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return `${`${date.getHours()}`.padStart(2, "0")}:${`${date.getMinutes()}`.padStart(2, "0")}`;
}

function normalizeTime(value: string, fallback: string) {
  const match = value.trim().match(/^(\d{1,2})(?::?(\d{2}))?$/);
  if (!match) return fallback;
  const hours = Math.min(Number(match[1]), 23);
  const minutes = Math.min(Number(match[2] ?? "0"), 59);
  return `${`${hours}`.padStart(2, "0")}:${`${minutes}`.padStart(2, "0")}`;
}

function localDateTimeWithOffset(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  const hours = `${date.getHours()}`.padStart(2, "0");
  const minutes = `${date.getMinutes()}`.padStart(2, "0");
  const timezoneOffset = -date.getTimezoneOffset();
  const sign = timezoneOffset >= 0 ? "+" : "-";
  const absoluteOffset = Math.abs(timezoneOffset);
  const offsetHours = `${Math.floor(absoluteOffset / 60)}`.padStart(2, "0");
  const offsetMinutes = `${absoluteOffset % 60}`.padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}:00${sign}${offsetHours}:${offsetMinutes}`;
}

function dateTimeToIso(dateValue: string, timeValue: string, fallbackTime: string) {
  if (!dateValue.trim()) return null;
  const [year, month, day] = dateValue.split("-").map(Number);
  if (!year || !month || !day) return null;
  const [hours, minutes] = normalizeTime(timeValue, fallbackTime).split(":").map(Number);
  return localDateTimeWithOffset(new Date(year, month - 1, day, hours, minutes, 0, 0));
}

export function EditTodoScreen({ navigation, route }: { navigation: any; route: { params: { todo: Todo } } }) {
  const todo = route.params.todo;
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(todo.title);
  const [description, setDescription] = useState(todo.description ?? "");
  const [startDate, setStartDate] = useState(toDateInput(todo.startAt));
  const [startTime, setStartTime] = useState(toTimeInput(todo.startAt, "09:00"));
  const [endDate, setEndDate] = useState(toDateInput(todo.endAt));
  const [endTime, setEndTime] = useState(toTimeInput(todo.endAt, "10:00"));
  const mutation = useMutation({
    mutationFn: () =>
      todosApi.update(token, todo.id, {
        description,
        endAt: dateTimeToIso(endDate, endTime, "10:00"),
        startAt: dateTimeToIso(startDate, startTime, "09:00"),
        title
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
      navigation.goBack();
    },
    onError: (error) => Alert.alert("Todo konnte nicht gespeichert werden", error instanceof Error ? error.message : "Fehler")
  });

  return (
    <Screen>
      <Field label="Titel" onChangeText={setTitle} value={title} />
      <Field label="Beschreibung" multiline onChangeText={setDescription} value={description} />
      <Field label="Startdatum (YYYY-MM-DD)" onChangeText={setStartDate} value={startDate} />
      <Field label="Startzeit (HH:MM)" onBlur={() => setStartTime(normalizeTime(startTime, "09:00"))} onChangeText={setStartTime} value={startTime} />
      <Field label="Enddatum (YYYY-MM-DD)" onChangeText={setEndDate} value={endDate} />
      <Field label="Endzeit (HH:MM)" onBlur={() => setEndTime(normalizeTime(endTime, "10:00"))} onChangeText={setEndTime} value={endTime} />
      <PrimaryButton loading={mutation.isPending} onPress={() => mutation.mutate()}>
        Änderungen speichern
      </PrimaryButton>
    </Screen>
  );
}
