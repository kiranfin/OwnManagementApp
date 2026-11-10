import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { BirthdayCalendar } from "../../components/birthdays/BirthdayCalendar";
import { useBirthdayColors } from "../../components/birthdays/birthdayTheme";
import { BirthdaySaveInput, BirthdaySheet } from "../../components/birthdays/BirthdaySheet";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { Fab } from "../../components/ui/Fab";
import { Cake } from "../../components/ui/icons";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StateView } from "../../components/ui/StateView";
import { StatusPill } from "../../components/ui/StatusPill";
import { SectionTitle } from "../../components/ui/Typography";
import { useBirthdayActions, useBirthdays } from "../../hooks/useBirthdays";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { Birthday } from "../../types";
import {
  daysUntil,
  formatBirthdayDay,
  relativeLabel,
  relativeTone,
  sortByNext,
  turningAge
} from "../../utils/birthdays";

function subLabel(birthday: Birthday, now: Date) {
  const age = turningAge(birthday, now);
  return age !== null && age > 0 ? `${formatBirthdayDay(birthday)} · wird ${age}` : formatBirthdayDay(birthday);
}

function summary(next: Birthday | undefined, now: Date) {
  if (!next) return "Noch keine Einträge";
  const days = daysUntil(next, now);
  if (days === 0) return `Nächster: ${next.name}, heute`;
  if (days === 1) return `Nächster: ${next.name}, morgen`;
  return `Nächster: ${next.name} ${relativeLabel(days)}`;
}

export function BirthdaysScreen({ navigation }: { navigation?: any }) {
  const colors = useThemeColors();
  const rose = useBirthdayColors();
  const birthdays = useBirthdays();
  const actions = useBirthdayActions();
  const [sheet, setSheet] = useState<{ birthday: Birthday | null; open: boolean }>({ birthday: null, open: false });

  if (birthdays.isLoading) return <StateView title="Geburtstage werden geladen" type="loading" />;
  if (birthdays.isError) {
    return <StateView message={birthdays.error.message} title="Geburtstage konnten nicht geladen werden" type="error" />;
  }

  const now = new Date();
  const all = birthdays.data ?? [];
  const sorted = sortByNext(all, now);
  const nextDays = sorted.length ? daysUntil(sorted[0], now) : 0;
  const nextUp = sorted.filter((birthday) => daysUntil(birthday, now) === nextDays);

  const closeSheet = () => setSheet((current) => ({ ...current, open: false }));

  const save = (input: BirthdaySaveInput, editing: Birthday | null) => {
    if (editing) {
      actions.update(editing.id, input, closeSheet);
      return;
    }
    actions.create(
      { ...input, note: input.note ?? undefined, year: input.year ?? undefined },
      closeSheet
    );
  };

  return (
    <>
      <Screen scroll={false}>
        <View style={styles.root}>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <ScreenHeader onBack={() => navigation?.goBack()} subtitle={summary(sorted[0], now)} title="Geburtstage" />

            {sorted.length ? (
              <>
                <Card style={styles.nextCard}>
                  <Text style={[styles.overline, { color: colors.muted }]}>Als Nächstes</Text>
                  {nextUp.map((birthday) => {
                    const days = daysUntil(birthday, now);
                    return (
                      <Pressable
                        accessibilityRole="button"
                        key={birthday.id}
                        onPress={() => setSheet({ birthday, open: true })}
                        style={styles.nextRow}
                      >
                        <View style={[styles.nextIcon, { backgroundColor: rose.soft }]}>
                          <Cake color={rose.text} size={22} />
                        </View>
                        <View style={styles.rowText}>
                          <Text numberOfLines={1} style={[styles.nextName, { color: colors.text }]}>
                            {birthday.name}
                          </Text>
                          <Text numberOfLines={1} style={[styles.meta, { color: colors.muted }]}>
                            {subLabel(birthday, now)}
                          </Text>
                        </View>
                        <StatusPill label={relativeLabel(days)} tone={relativeTone(days)} />
                      </Pressable>
                    );
                  })}
                </Card>

                <BirthdayCalendar birthdays={all} />

                <View style={styles.section}>
                  <SectionTitle>{`Demnächst · ${sorted.length}`}</SectionTitle>
                  <View style={[styles.list, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    {sorted.map((birthday, index) => {
                      const days = daysUntil(birthday, now);
                      return (
                        <Pressable
                          accessibilityRole="button"
                          key={birthday.id}
                          onPress={() => setSheet({ birthday, open: true })}
                          style={({ pressed }) => [
                            styles.row,
                            index > 0 && { borderColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
                            pressed && styles.pressed
                          ]}
                        >
                          <View style={[styles.avatar, { backgroundColor: rose.soft }]}>
                            <Text style={[styles.avatarText, { color: rose.text }]}>{birthday.name.charAt(0).toUpperCase()}</Text>
                          </View>
                          <View style={styles.rowText}>
                            <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
                              {birthday.name}
                            </Text>
                            <Text numberOfLines={1} style={[styles.rowMeta, { color: colors.muted }]}>
                              {subLabel(birthday, now)}
                            </Text>
                          </View>
                          <StatusPill label={relativeLabel(days)} tone={relativeTone(days)} />
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </>
            ) : (
              <StateView
                message="Tippe auf „Geburtstag“, um den ersten einzutragen."
                title="Noch keine Geburtstage"
              />
            )}
          </ScrollView>

          <Fab label="Geburtstag" onPress={() => setSheet({ birthday: null, open: true })} />
        </View>
      </Screen>

      <BirthdaySheet
        birthday={sheet.birthday}
        onClose={closeSheet}
        onDelete={(birthday) => actions.remove(birthday, closeSheet)}
        onSave={save}
        saving={actions.saving}
        visible={sheet.open}
      />
    </>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: "center",
    borderRadius: radius.full,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  avatarText: {
    fontSize: 14,
    fontWeight: "600"
  },
  content: {
    gap: spacing.lg,
    paddingBottom: 116
  },
  list: {
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: 14
  },
  meta: {
    ...typography.meta
  },
  name: {
    ...typography.body
  },
  nextCard: {
    gap: 10
  },
  nextIcon: {
    alignItems: "center",
    borderRadius: 14,
    height: 44,
    justifyContent: "center",
    width: 44
  },
  nextName: {
    ...typography.section
  },
  nextRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md
  },
  overline: {
    ...typography.overline
  },
  pressed: {
    opacity: 0.6
  },
  root: {
    flex: 1
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 60
  },
  rowMeta: {
    fontSize: 12,
    fontWeight: "500"
  },
  rowText: {
    flex: 1,
    gap: 2,
    minWidth: 0
  },
  section: {
    gap: spacing.sm
  }
});
