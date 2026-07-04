import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { CheckCircle2, Clock, Plus, Repeat, Sparkles } from "lucide-react-native";
import { householdApi } from "../../api/household.api";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { StateView } from "../../components/ui/StateView";
import { Muted, SectionTitle } from "../../components/ui/Typography";
import { useAuthStore } from "../../store/auth.store";
import { colors } from "../../theme/colors";
import { HouseholdTask } from "../../types";

function recurrenceLabel(value: string) {
  if (value === "DAILY") return "Taeglich";
  if (value === "MONTHLY") return "Monatlich";
  if (value === "CUSTOM_INTERVAL") return "Individuell";
  return "Woechentlich";
}

function dueLabel(date: string | null) {
  if (!date) return { color: colors.muted, label: "Noch nicht geplant" };
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const due = new Date(date);
  due.setHours(0, 0, 0, 0);
  const days = Math.round((due.getTime() - now.getTime()) / 86_400_000);

  if (days < 0) return { color: colors.danger, label: `${Math.abs(days)}d ueberfaellig` };
  if (days === 0) return { color: colors.warning, label: "Heute faellig" };
  if (days === 1) return { color: colors.warning, label: "Morgen" };
  return { color: colors.muted, label: `in ${days} Tagen` };
}

function TaskCard({ loading, onComplete, task }: { loading: boolean; onComplete: () => void; task: HouseholdTask }) {
  const due = dueLabel(task.nextDueAt);

  return (
    <Card>
      <View style={styles.taskHeader}>
        <View style={[styles.taskIcon, { backgroundColor: `${due.color}18` }]}>
          <Repeat color={due.color} size={20} />
        </View>
        <View style={styles.taskText}>
          <Text style={styles.taskTitle}>{task.title}</Text>
          {task.description ? <Text numberOfLines={2} style={styles.description}>{task.description}</Text> : null}
        </View>
      </View>
      <View style={styles.metaRow}>
        <View style={styles.badge}>
          <Clock color={colors.muted} size={13} />
          <Text style={styles.badgeMuted}>{recurrenceLabel(task.recurrenceType)}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: `${due.color}18` }]}>
          <Text style={[styles.badgeText, { color: due.color }]}>{due.label}</Text>
        </View>
      </View>
      <PrimaryButton loading={loading} onPress={onComplete}>
        Erledigt
      </PrimaryButton>
    </Card>
  );
}

export function HouseholdScreen() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const tasks = useQuery({ queryFn: () => householdApi.list(token), queryKey: ["household"] });
  const createMutation = useMutation({
    mutationFn: () => householdApi.create(token, { recurrenceType: "WEEKLY", title }),
    onSuccess: () => {
      setTitle("");
      queryClient.invalidateQueries({ queryKey: ["household"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
    },
    onError: (error) => Alert.alert("Aufgabe konnte nicht erstellt werden", error instanceof Error ? error.message : "Fehler")
  });
  const completeMutation = useMutation({
    mutationFn: (task: HouseholdTask) => householdApi.complete(token, task.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["household"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
    }
  });

  const sortedTasks = useMemo(() => {
    return [...(tasks.data ?? [])].sort((a, b) => {
      if (!a.nextDueAt) return 1;
      if (!b.nextDueAt) return -1;
      return new Date(a.nextDueAt).getTime() - new Date(b.nextDueAt).getTime();
    });
  }, [tasks.data]);

  if (tasks.isLoading) return <StateView title="Haushalt wird geladen" type="loading" />;
  if (tasks.isError) return <StateView message={tasks.error.message} title="Haushalt konnte nicht geladen werden" type="error" />;

  const dueNow = sortedTasks.filter((task) => task.nextDueAt && dueLabel(task.nextDueAt).color !== colors.muted).length;

  return (
    <Screen>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Haushalt</Text>
          <Muted>{dueNow ? `${dueNow} Aufgaben brauchen Aufmerksamkeit` : "Alles im Rhythmus"}</Muted>
        </View>
        <View style={styles.headerIcon}>
          <Sparkles color="#FFFFFF" size={20} />
        </View>
      </View>

      <Card style={styles.quickCard}>
        <SectionTitle>Wiederkehrend anlegen</SectionTitle>
        <Field label="Neue Aufgabe" onChangeText={setTitle} placeholder="z.B. Bad putzen" value={title} />
        <View style={styles.quickRow}>
          <View style={styles.quickPill}>
            <Repeat color={colors.primary} size={15} />
            <Text style={styles.quickPillText}>Woechentlich</Text>
          </View>
          <Pressable disabled={!title.trim() || createMutation.isPending} onPress={() => createMutation.mutate()} style={styles.plusButton}>
            <Plus color="#FFFFFF" size={19} />
          </Pressable>
        </View>
      </Card>

      <View style={styles.summaryGrid}>
        <Card style={styles.summaryCard}>
          <CheckCircle2 color={colors.success} size={19} />
          <Text style={styles.summaryValue}>{sortedTasks.length}</Text>
          <Text style={styles.summaryLabel}>Routinen</Text>
        </Card>
        <Card style={styles.summaryCard}>
          <Clock color={colors.warning} size={19} />
          <Text style={styles.summaryValue}>{dueNow}</Text>
          <Text style={styles.summaryLabel}>Faellig</Text>
        </Card>
      </View>

      {sortedTasks.length ? (
        sortedTasks.map((task) => (
          <TaskCard key={task.id} loading={completeMutation.isPending} onComplete={() => completeMutation.mutate(task)} task={task} />
        ))
      ) : (
        <StateView title="Keine Haushaltsaufgaben" message="Lege eine wiederkehrende Aufgabe an." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    backgroundColor: colors.input,
    borderRadius: 999,
    flexDirection: "row",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  badgeMuted: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "800"
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "900"
  },
  description: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  headerIcon: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 16,
    height: 48,
    justifyContent: "center",
    width: 48
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  plusButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 14,
    height: 46,
    justifyContent: "center",
    width: 46
  },
  quickCard: {
    gap: 12
  },
  quickPill: {
    alignItems: "center",
    backgroundColor: colors.accentSoft,
    borderRadius: 999,
    flex: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 46,
    paddingHorizontal: 14
  },
  quickPillText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "900"
  },
  quickRow: {
    flexDirection: "row",
    gap: 10
  },
  summaryCard: {
    flex: 1
  },
  summaryGrid: {
    flexDirection: "row",
    gap: 12
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "800"
  },
  summaryValue: {
    color: colors.text,
    fontSize: 27,
    fontWeight: "900"
  },
  taskHeader: {
    flexDirection: "row",
    gap: 12
  },
  taskIcon: {
    alignItems: "center",
    borderRadius: 14,
    height: 42,
    justifyContent: "center",
    width: 42
  },
  taskText: {
    flex: 1,
    gap: 4
  },
  taskTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900"
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: "900"
  }
});
