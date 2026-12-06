import { View } from "react-native";
import { Birthday } from "../../types";
import { daysUntil, namesWithAge, nextOccurrence } from "../../utils/birthdays";
import { useTokens } from "../../theme/useTokens";
import { Card } from "../ui/Card";
import { Cake, ChevronRight } from "../ui/icons";
import { IconTile } from "../ui/ListGroup";
import { Text } from "../ui/Text";

type TodayBirthdayCardProps = {
  birthdays: Birthday[];
  onPress: () => void;
};

/** Small hint on Heute. Renders only when someone has a birthday today or tomorrow. */
export function TodayBirthdayCard({ birthdays, onPress }: TodayBirthdayCardProps) {
  const tokens = useTokens();
  const now = new Date();

  const forDay = (days: number) => birthdays.filter((birthday) => daysUntil(birthday, now) === days);
  const today = forDay(0);
  const tomorrow = forDay(1);

  if (!today.length && !tomorrow.length) return null;

  return (
    <Card className="min-h-[68px] flex-row items-center gap-3 py-3" onPress={onPress}>
      <IconTile icon={Cake} size={40} tone="red" />
      <View className="min-w-0 flex-1 gap-0.5">
        {today.length ? (
          <Text numberOfLines={1} variant="body">
            <Text variant="label">Heute: </Text>
            {namesWithAge(today, nextOccurrence(today[0], now))}
          </Text>
        ) : null}
        {tomorrow.length ? (
          <Text numberOfLines={1} tone={today.length ? "muted" : "ink"} variant={today.length ? "bodyS" : "body"}>
            <Text variant={today.length ? "labelS" : "label"}>Morgen: </Text>
            {namesWithAge(tomorrow, nextOccurrence(tomorrow[0], now))}
          </Text>
        ) : null}
      </View>
      <ChevronRight color={tokens.inkFaint} size={18} />
    </Card>
  );
}
