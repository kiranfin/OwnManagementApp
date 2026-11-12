import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert } from "react-native";
import { todosApi } from "../../api/todos.api";
import { Screen } from "../../components/layout/Screen";
import { Field } from "../../components/ui/Field";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { useAuthStore } from "../../store/auth.store";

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
  if (!dateValue.trim()) return undefined;
  const [year, month, day] = dateValue.split("-").map(Number);
  if (!year || !month || !day) return undefined;
  const [hours, minutes] = normalizeTime(timeValue, fallbackTime).split(":").map(Number);
  return localDateTimeWithOffset(new Date(year, month - 1, day, hours, minutes, 0, 0));
}

export function CreateTodoScreen({ navigation }: { navigation: any }) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endDate, setEndDate] = useState("");
  const [endTime, setEndTime] = useState("10:00");
  const mutation = useMutation({
    mutationFn: () =>
      todosApi.create(token, {
        description: description || undefined,
        endAt: dateTimeToIso(endDate, endTime, "10:00"),
        priorityLane: "SIDE",
        startAt: dateTimeToIso(startDate, startTime, "09:00"),
        title
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
      navigation.goBack();
    },
    onError: (error) => Alert.alert("Todo konnte nicht erstellt werden", error instanceof Error ? error.message : "Fehler")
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
        Speichern
      </PrimaryButton>
    </Screen>
  );
}
