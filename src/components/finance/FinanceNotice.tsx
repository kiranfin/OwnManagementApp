import { View } from "react-native";
import { Button } from "../ui/Button";
import { Text } from "../ui/Text";

type FinanceNoticeProps = {
  actionLabel: string;
  message: string;
  onAction: () => void;
  title: string;
};

/** Amber line on top of Finanzen when a connection needs the person (Scalable ends or ended, a bank waits for the approval). */
export function FinanceNotice({ actionLabel, message, onAction, title }: FinanceNoticeProps) {
  return (
    <View accessibilityRole="alert" className="gap-2.5 rounded-md bg-warning-soft px-4 py-3.5">
      <Text tone="warning" variant="h6">
        {title}
      </Text>
      <Text tone="warning" variant="bodyS">
        {message}
      </Text>
      <Button onPress={onAction} size="sm" style={{ alignSelf: "flex-start" }}>
        {actionLabel}
      </Button>
    </View>
  );
}
