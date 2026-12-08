import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Lock, Users } from "../ui/icons";
import { Text } from "../ui/Text";
import { PersonBadge } from "./PersonBadge";
import { AssigneeLabel } from "./assignment";

/** Who a routine is for, on its tile: initials and name, "Ihr beide", "Abwechselnd, jetzt du" or "Nur du". */
export function AssigneeChip({ label, myId }: { label: AssigneeLabel; myId: string | undefined }) {
  const tokens = useTokens();

  return (
    <View className="min-h-7 flex-row items-center gap-1.5 self-start rounded-full bg-surface-sunken py-[3px] pl-[3px] pr-2.5">
      {label.person ? (
        <PersonBadge mine={label.person.id === myId} person={label.person} />
      ) : (
        <View className="size-6 items-center justify-center">
          {label.kind === "private" ? <Lock color={tokens.inkSoft} size={14} /> : <Users color={tokens.inkSoft} size={14} />}
        </View>
      )}
      <Text className="shrink" numberOfLines={1} tone="soft" variant="caption">
        {label.text}
      </Text>
    </View>
  );
}
