import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { CocSummary } from "../../utils/coc";
import { Card } from "../ui/Card";
import { ChevronRight } from "../ui/icons";
import { Text } from "../ui/Text";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-w-0 flex-1 rounded-sm bg-surface-sunken px-3 py-2.5">
      <Text tone="muted" variant="caption">
        {label}
      </Text>
      <Text numberOfLines={1} tabular variant="h5">
        {value}
      </Text>
    </View>
  );
}

/** Short profile: name, clan, Rathaus, trophies and league. Tap opens the CoC Tracker app. */
export function CocProfileCard({ onPress, profile }: { onPress: () => void; profile: CocSummary["profile"] }) {
  const tokens = useTokens();

  return (
    <Card onPress={onPress}>
      <View className="flex-row items-center justify-between gap-2">
        <View className="min-w-0 flex-1">
          <Text numberOfLines={1} variant="h4">
            {profile.name}
          </Text>
          <Text numberOfLines={1} tone="muted" variant="bodyS">
            {profile.clanName ?? "Kein Clan"}
          </Text>
        </View>
        <ChevronRight color={tokens.inkMuted} size={20} />
      </View>
      <View className="flex-row gap-2">
        <Fact label="Rathaus" value={String(profile.townHall)} />
        <Fact label="Trophäen" value={profile.trophies.toLocaleString("de-DE")} />
        <Fact label="Liga" value={profile.leagueName ?? "k. A."} />
      </View>
    </Card>
  );
}
