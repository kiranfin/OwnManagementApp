import { StyleSheet, Text, View } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { Birthday } from "../../types";
import { daysUntil, namesWithAge, nextOccurrence } from "../../utils/birthdays";
import { Card } from "../ui/Card";
import { Cake, ChevronRight } from "../ui/icons";
import { useBirthdayColors } from "./birthdayTheme";

type TodayBirthdayCardProps = {
  birthdays: Birthday[];
  onPress: () => void;
};

/** Small hint on Heute. Renders only when someone has a birthday today or tomorrow. */
export function TodayBirthdayCard({ birthdays, onPress }: TodayBirthdayCardProps) {
  const colors = useThemeColors();
  const rose = useBirthdayColors();
  const now = new Date();

  const forDay = (days: number) => birthdays.filter((birthday) => daysUntil(birthday, now) === days);
  const today = forDay(0);
  const tomorrow = forDay(1);

  if (!today.length && !tomorrow.length) return null;

  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={[styles.icon, { backgroundColor: rose.soft }]}>
        <Cake color={rose.text} size={20} />
      </View>
      <View style={styles.text}>
        {today.length ? (
          <Text numberOfLines={1} style={[styles.primary, { color: colors.text }]}>
            <Text style={styles.label}>Heute: </Text>
            {namesWithAge(today, nextOccurrence(today[0], now))}
          </Text>
        ) : null}
        {tomorrow.length ? (
          <Text
            numberOfLines={1}
            style={today.length ? [styles.secondary, { color: colors.muted }] : [styles.primary, { color: colors.text }]}
          >
            <Text style={today.length ? styles.secondaryLabel : styles.label}>Morgen: </Text>
            {namesWithAge(tomorrow, nextOccurrence(tomorrow[0], now))}
          </Text>
        ) : null}
      </View>
      <ChevronRight color={colors.muted} size={18} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 68,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  icon: {
    alignItems: "center",
    borderRadius: 13,
    height: 40,
    justifyContent: "center",
    width: 40
  },
  label: {
    fontWeight: "700"
  },
  primary: {
    fontSize: 15,
    fontWeight: "500"
  },
  secondary: {
    fontSize: 13,
    fontWeight: "500"
  },
  secondaryLabel: {
    fontWeight: "600"
  },
  text: {
    flex: 1,
    gap: 3,
    minWidth: 0
  }
});
