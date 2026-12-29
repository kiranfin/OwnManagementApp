import { Pressable, View } from "react-native";
import { BirthdayCalendar } from "../../components/birthdays/BirthdayCalendar";
import { BirthdaysSheet } from "../../components/birthdays/BirthdaysSheet";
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
import { daysUntil, relativeLabel, relativeTone } from "../../utils/birthdays";
import { BirthdaysRouteParams, subLabel, useBirthdaysScreen } from "./useBirthdaysScreen";

/** Geburtstage: next birthdays, month calendar and the full list, with a sheet to add and edit. */
export function BirthdaysScreen({ navigation, route }: { navigation?: { goBack(): void }; route?: { params?: BirthdaysRouteParams } }) {
  const screen = useBirthdaysScreen(route?.params);
  const { all, birthdays, nextUp, now, openSheet, sorted, summary } = screen;

  if (birthdays.isLoading) return <StateView title="Geburtstage werden geladen" type="loading" />;
  if (birthdays.isError && !birthdays.data) {
    return <StateView actionLabel="Erneut versuchen" message={birthdays.error.message} onAction={() => birthdays.refetch()} title="Geburtstage konnten nicht geladen werden" type="error" />;
  }

  return (
    <View className="flex-1">
      <Screen fab onRefresh={() => birthdays.refetch()}>
        <ScreenHeader onBack={() => navigation?.goBack()} subtitle={summary} title="Geburtstage" />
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

      <BirthdaysSheet screen={screen} />
    </View>
  );
}
