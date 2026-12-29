import { BirthdaysSheet } from "../../components/birthdays/BirthdaysSheet";
import { BirthdayYear } from "../../components/birthdays/desktop/BirthdayYear";
import { PageHeader } from "../../components/layout/desktop/PageHeader";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Cake, Plus } from "../../components/ui/icons";
import { IconTile } from "../../components/ui/ListGroup";
import { PressableScale } from "../../components/ui/PressableScale";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { View } from "react-native";
import { daysUntil, relativeLabel } from "../../utils/birthdays";
import { BirthdaysRouteParams, subLabel, useBirthdaysScreen } from "./useBirthdaysScreen";

const PAGE_WIDTH = 1240;
/** As many of the next birthdays get a large card. */
const NEXT_CARDS = 3;
const NEXT_GRID = { display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" } as const;

/** Geburtstage in the Windows app: the next ones as cards, below them the year, a person opens in the side panel. */
export function BirthdaysScreen({ route }: { route?: { params?: BirthdaysRouteParams } }) {
  const screen = useBirthdaysScreen(route?.params);
  const { all, birthdays, now, openSheet, sheet, sorted, summary } = screen;

  if (birthdays.isLoading) return <StateView title="Geburtstage werden geladen" type="loading" />;
  if (birthdays.isError && !birthdays.data) {
    return <StateView actionLabel="Erneut versuchen" message={birthdays.error.message} onAction={() => birthdays.refetch()} title="Geburtstage konnten nicht geladen werden" type="error" />;
  }

  return (
    <Screen columnWidth={PAGE_WIDTH} onRefresh={() => birthdays.refetch()}>
      <PageHeader
        actions={
          <Button icon={Plus} onPress={() => openSheet(null)} size="sm">
            Geburtstag
          </Button>
        }
        subtitle={summary}
        title="Geburtstage"
      />
      <StaleNotice query={birthdays} />

      {sorted.length ? (
        <>
          <div style={NEXT_GRID}>
            {sorted.slice(0, NEXT_CARDS).map((birthday) => (
              <PressableScale accessibilityRole="button" className="flex-row items-center gap-3 rounded-md border border-line p-4" key={birthday.id} onPress={() => openSheet(birthday)}>
                <IconTile icon={Cake} size={40} tone="red" />
                <View className="min-w-0 flex-1">
                  <Text numberOfLines={1} variant="h5">
                    {birthday.name}
                  </Text>
                  <Text numberOfLines={1} tone="muted" variant="bodyS">
                    {`${relativeLabel(daysUntil(birthday, now))}, ${subLabel(birthday, now)}`}
                  </Text>
                </View>
              </PressableScale>
            ))}
          </div>
          <BirthdayYear birthdays={all} now={now} onOpen={openSheet} selectedId={sheet.open ? sheet.id : null} />
        </>
      ) : (
        <StateView actionLabel="Geburtstag eintragen" icon={Cake} message="Trag den ersten Geburtstag ein." onAction={() => openSheet(null)} title="Noch keine Geburtstage" />
      )}

      <BirthdaysSheet screen={screen} />
    </Screen>
  );
}
