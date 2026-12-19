import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Birthday } from "../../types";
import { namesWithAge } from "../../utils/birthdays";
import { openGiftCount } from "../../utils/gifts";
import { addDays } from "../../utils/todoDates";
import { TodayWidget, todayWidgetText } from "../today/TodayWidget";
import { Cake } from "../ui/icons";
import { Text } from "../ui/Text";

const TONE = "red";

type TodayBirthdayWidgetProps = {
  onCreate: () => void;
  onPress: () => void;
  /** From `birthdaysSoon`. The caller renders the widget only while one of the lists has someone. */
  today: Birthday[];
  tomorrow: Birthday[];
};

/** "2 Geschenkideen offen", null without open ideas. */
function giftLine(people: Birthday[]) {
  const count = people.reduce((sum, person) => sum + openGiftCount(person), 0);
  if (!count) return null;
  return `${count} ${count === 1 ? "Geschenkidee" : "Geschenkideen"} offen`;
}

/** Birthday tile on Heute, next to Bus und Bahn: today's people big, tomorrow's (or the open gift ideas) in the last line. */
export function TodayBirthdayWidget({ onCreate, onPress, today, tomorrow }: TodayBirthdayWidgetProps) {
  const tokens = useTokens();
  const now = new Date();
  const isToday = today.length > 0;
  const people = isToday ? today : tomorrow;
  const names = namesWithAge(people, isToday ? now : addDays(now, 1));
  const verb = people.length === 1 ? "hat" : "haben";
  const when = `${verb} ${isToday ? "heute" : "morgen"} Geburtstag`;
  const next = isToday && tomorrow.length ? `Morgen ${namesWithAge(tomorrow, addDays(now, 1))}` : giftLine(people);

  return (
    <TodayWidget accessibilityLabel={[`${names} ${when}`, next].filter(Boolean).join(". ")} createLabel="Geburtstag anlegen" onCreate={onCreate} onPress={onPress} size="half" tone={TONE}>
      <Cake color={tokens.tagRedText} size={24} />
      <View>
        <Text className={todayWidgetText[TONE]} numberOfLines={2} variant="h4">
          {names}
        </Text>
        <Text className={todayWidgetText[TONE]} numberOfLines={1} variant="bodyS">
          {when}
        </Text>
      </View>
      {next ? (
        <Text className={todayWidgetText[TONE]} numberOfLines={1} variant="caption">
          {next}
        </Text>
      ) : null}
    </TodayWidget>
  );
}
