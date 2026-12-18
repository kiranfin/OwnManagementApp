import { useState } from "react";
import { Pressable, View } from "react-native";
import { BirthdayCalendar } from "../../components/birthdays/BirthdayCalendar";
import { BirthdaySaveInput, BirthdaySheet } from "../../components/birthdays/BirthdaySheet";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { Fab } from "../../components/ui/Fab";
import { Cake } from "../../components/ui/icons";
import { ListGroup, IconTile } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { StatusPill } from "../../components/ui/StatusPill";
import { Text } from "../../components/ui/Text";
import { SectionTitle } from "../../components/ui/Typography";
import { useBirthdayActions, useBirthdays } from "../../hooks/useBirthdays";
import { Birthday } from "../../types";
import { daysUntil, formatBirthdayDay, relativeLabel, relativeTone, sortByNext, turningAge } from "../../utils/birthdays";
import { giftCountLabel } from "../../utils/gifts";
import { useLinkAction } from "../../hooks/useLinkAction";

/** "4. Mai, wird 25 · 2 Ideen". */
function subLabel(birthday: Birthday, now: Date) {
  const age = turningAge(birthday, now);
  const day = age !== null && age > 0 ? `${formatBirthdayDay(birthday)}, wird ${age}` : formatBirthdayDay(birthday);
  return [day, giftCountLabel(birthday)].filter(Boolean).join(" · ");
}

function summary(next: Birthday | undefined, now: Date) {
  if (!next) return "Noch keine Einträge";
  const days = daysUntil(next, now);
  if (days === 0) return `Nächster: ${next.name}, heute`;
  if (days === 1) return `Nächster: ${next.name}, morgen`;
  return `Nächster: ${next.name} ${relativeLabel(days)}`;
}

/** Geburtstage: next birthdays, month calendar and the full list, with a sheet to add and edit. */
export function BirthdaysScreen({ navigation, route }: { navigation?: { goBack(): void }; route?: { params?: { create?: boolean } } }) {
  const birthdays = useBirthdays();
  const actions = useBirthdayActions();
  // The id, not the object: the sheet reads the person from the list, so gift changes in the cache show at once.
  const [sheet, setSheet] = useState<{ id: string | null; open: boolean }>({ id: null, open: false });
  const params = route?.params;
  // The long press on the Heute widget opens the form right away.
  useLinkAction(params?.create ? params : null, () => setSheet({ id: null, open: true }));

  if (birthdays.isLoading) return <StateView title="Geburtstage werden geladen" type="loading" />;
  if (birthdays.isError && !birthdays.data) {
    return <StateView actionLabel="Erneut versuchen" message={birthdays.error.message} onAction={() => birthdays.refetch()} title="Geburtstage konnten nicht geladen werden" type="error" />;
  }

  const now = new Date();
  const all = birthdays.data ?? [];
  const sorted = sortByNext(all, now);
  const nextDays = sorted.length ? daysUntil(sorted[0], now) : 0;
  const nextUp = sorted.filter((birthday) => daysUntil(birthday, now) === nextDays);

  const closeSheet = () => setSheet((current) => ({ ...current, open: false }));
  const openSheet = (birthday: Birthday | null) => setSheet({ id: birthday?.id ?? null, open: true });
  const sheetBirthday = sheet.id ? (all.find((birthday) => birthday.id === sheet.id) ?? null) : null;

  const save = (input: BirthdaySaveInput, editing: Birthday | null) => {
    if (editing) {
      actions.update(editing.id, input, closeSheet);
      return;
    }
    actions.create({ ...input, leadDays: input.leadDays ?? undefined, note: input.note ?? undefined, year: input.year ?? undefined }, closeSheet);
  };

  return (
    <View className="flex-1">
      <Screen fab onRefresh={() => birthdays.refetch()}>
        <ScreenHeader onBack={() => navigation?.goBack()} subtitle={summary(sorted[0], now)} title="Geburtstage" />
        <StaleNotice query={birthdays} />

        {sorted.length ? (
          <>
            <Card>
              <Text className="uppercase" tone="muted" variant="caption">
                Als Nächstes
              </Text>
              {nextUp.map((birthday) => (
                <Pressable accessibilityRole="button" className="flex-row items-center gap-3 active:opacity-70" key={birthday.id} onPress={() => openSheet(birthday)}>
                  <IconTile icon={Cake} size={40} tone="red" />
                  <View className="min-w-0 flex-1">
                    <Text numberOfLines={1} variant="h5">
                      {birthday.name}
                    </Text>
                    <Text numberOfLines={1} tone="muted" variant="bodyS">
                      {subLabel(birthday, now)}
                    </Text>
                  </View>
                  <View className="self-center">
                    <StatusPill label={relativeLabel(daysUntil(birthday, now))} tone={relativeTone(daysUntil(birthday, now))} />
                  </View>
                </Pressable>
              ))}
            </Card>

            <BirthdayCalendar birthdays={all} />

            <View className="gap-2">
              <SectionTitle>{`Demnächst, ${sorted.length}`}</SectionTitle>
              <ListGroup>
                {sorted.map((birthday) => {
                  const days = daysUntil(birthday, now);
                  return (
                    <Pressable accessibilityRole="button" className="min-h-[60px] flex-row items-center gap-3 px-4 py-2 active:opacity-70" key={birthday.id} onPress={() => openSheet(birthday)}>
                      <View className="size-9 items-center justify-center rounded-full bg-tag-red">
                        <Text className="text-tag-red-text" variant="labelS">
                          {birthday.name.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View className="min-w-0 flex-1">
                        <Text numberOfLines={1} variant="body">
                          {birthday.name}
                        </Text>
                        <Text numberOfLines={1} tone="muted" variant="bodyS">
                          {subLabel(birthday, now)}
                        </Text>
                      </View>
                      <View className="self-center">
                        <StatusPill label={relativeLabel(days)} tone={relativeTone(days)} />
                      </View>
                    </Pressable>
                  );
                })}
              </ListGroup>
            </View>
          </>
        ) : (
          <StateView icon={Cake} message="Tippe auf Geburtstag, um den ersten einzutragen." title="Noch keine Geburtstage" />
        )}
      </Screen>

      <View className="absolute inset-x-4 bottom-4">
        <Fab label="Geburtstag" onPress={() => openSheet(null)} />
      </View>

      <BirthdaySheet
        birthday={sheetBirthday}
        onClose={closeSheet}
        onDelete={(birthday) => actions.remove(birthday, closeSheet)}
        onSave={save}
        saving={actions.saving}
        visible={sheet.open}
      />
    </View>
  );
}
