import { Pressable, View } from "react-native";
import { Birthday } from "../../../types";
import { ageOnDate, birthdaysByMonth, formatBirthdayDay } from "../../../utils/birthdays";
import { Text } from "../../ui/Text";

const GRID = { display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))" } as const;

type BirthdayYearProps = {
  birthdays: Birthday[];
  now: Date;
  onOpen: (birthday: Birthday) => void;
  selectedId: string | null;
};

/** The whole year at a glance: one card per month with day, name and the age turned this year. */
export function BirthdayYear({ birthdays, now, onOpen, selectedId }: BirthdayYearProps) {
  const year = now.getFullYear();

  return (
    <View className="gap-2.5">
      <Text variant="h6">{`${year} auf einen Blick`}</Text>
      <div style={GRID}>
        {birthdaysByMonth(birthdays).map((month, index) => (
          <View className="min-h-[122px] rounded-md border border-line px-2 pb-2 pt-3" key={month.name}>
            <Text className="px-2 pb-1" tone={index === now.getMonth() ? "accent" : "ink"} variant="h6">
              {month.name}
            </Text>
            {month.people.map((birthday) => {
              const age = ageOnDate(birthday, new Date(year, index, birthday.day));
              return (
                <Pressable
                  accessibilityLabel={`${birthday.name}, ${formatBirthdayDay(birthday)}`}
                  accessibilityRole="button"
                  className={`h-[34px] w-full flex-row items-center gap-2 rounded-xs px-2 ${selectedId === birthday.id ? "bg-accent-soft" : ""}`}
                  key={birthday.id}
                  onPress={() => onOpen(birthday)}
                >
                  <View className="min-w-[30px] items-center rounded-xs bg-tag-red px-1.5 py-0.5">
                    <Text className="text-tag-red-text" tabular variant="caption">{`${birthday.day}.`}</Text>
                  </View>
                  <Text className="min-w-0 flex-1" numberOfLines={1} variant="bodyS">
                    {birthday.name}
                  </Text>
                  <Text tabular tone="muted" variant="bodyS">
                    {age !== null && age > 0 ? age : ""}
                  </Text>
                </Pressable>
              );
            })}
            {month.people.length === 0 ? (
              <Text className="px-2 py-1" tone="muted" variant="bodyS">
                Niemand
              </Text>
            ) : null}
          </View>
        ))}
      </div>
    </View>
  );
}
