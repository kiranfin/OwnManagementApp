import { View } from "react-native";
import { CocSummary } from "../../utils/coc";
import { Text } from "../ui/Text";

/** Profile as one slim strip of three facts (Rathaus, Trophäen, Liga) with hairline dividers. */
export function CocProfileStrip({ profile }: { profile: CocSummary["profile"] }) {
  const facts = [
    { label: "Rathaus", value: String(profile.townHall) },
    { label: "Trophäen", value: profile.trophies.toLocaleString("de-DE") },
    { label: "Liga", value: profile.leagueName ?? "k. A." }
  ];

  return (
    <View className="gap-2">
      <Text className="px-1" tone="muted" variant="labelS">
        Profil von {profile.name}
      </Text>
      <View className="flex-row overflow-hidden rounded-md border border-line bg-surface">
        {facts.map((fact, index) => (
          <View
            accessibilityLabel={`${fact.label} ${fact.value}`}
            accessible
            className={`min-w-0 flex-1 gap-0.5 px-3 py-3.5 ${index > 0 ? "border-l border-line" : ""}`}
            key={fact.label}
          >
            <Text adjustsFontSizeToFit numberOfLines={1} tabular variant="h4">
              {fact.value}
            </Text>
            <Text tone="muted" variant="caption">
              {fact.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
