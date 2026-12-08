import { View } from "react-native";
import { IconTile } from "../ui/ListGroup";
import { Users } from "../ui/icons";
import { Switch } from "../ui/Switch";
import { Text } from "../ui/Text";

type SharedSwitchProps = {
  onChange: (shared: boolean) => void;
  /** What is shared, as it reads in the sentence: "diese Routine" or "diesen Markt". */
  subject: string;
  value: boolean;
};

/** "Geteilt" switch of the routine and market sheets. Only shown to people who are in a household. */
export function SharedSwitch({ onChange, subject, value }: SharedSwitchProps) {
  return (
    <View className="flex-row items-center gap-3 rounded-md bg-surface-sunken p-3">
      <IconTile icon={Users} size={40} tone="accent" />
      <View className="min-w-0 flex-1 gap-0.5">
        <Text variant="h6">Geteilt</Text>
        <Text tone="muted" variant="bodyS">
          {value ? `Ihr beide seht ${subject}` : `Nur du siehst ${subject}`}
        </Text>
      </View>
      <Switch accessibilityLabel="Geteilt" onChange={onChange} value={value} />
    </View>
  );
}
