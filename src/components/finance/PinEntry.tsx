import { ReactNode } from "react";
import { View } from "react-native";
import { PIN_LENGTH } from "../../utils/financeLock";
import { CodeBoxes, CodeState } from "../ui/CodeBoxes";
import { IconTile } from "../ui/ListGroup";
import { Lock } from "../ui/icons";
import { Text } from "../ui/Text";
import { PinPad } from "./PinPad";

type PinEntryProps = {
  /** Below the pad, for example "PIN vergessen". */
  footer?: ReactNode;
  /** The line under the boxes: a hint, an error or the wait. */
  message?: string;
  messageTone?: "danger" | "muted";
  onBackspace: () => void;
  onBiometric?: () => void;
  onDigit: (digit: string) => void;
  padDisabled?: boolean;
  state: CodeState;
  subtitle: string;
  title: string;
  value: string;
};

/** The shared look of every PIN screen: lock tile, title, four dots, a message line and the pad. */
export function PinEntry({ footer, message, messageTone = "muted", onBackspace, onBiometric, onDigit, padDisabled, state, subtitle, title, value }: PinEntryProps) {
  return (
    <View className="flex-1 justify-between gap-6 py-6">
      <View className="items-center gap-6">
        <View className="items-center gap-3">
          <IconTile icon={Lock} round size={40} tone="teal" />
          <View className="items-center gap-1">
            <Text variant="h3">{title}</Text>
            <Text tone="muted" variant="body">
              {subtitle}
            </Text>
          </View>
        </View>
        <View className="w-full max-w-[280px] gap-3">
          <CodeBoxes focusAt={padDisabled || value.length >= PIN_LENGTH ? undefined : value.length} length={PIN_LENGTH} masked state={state} value={value} />
          <Text accessibilityLiveRegion="polite" className="min-h-[20px] text-center" tone={messageTone} variant="bodyS">
            {message ?? ""}
          </Text>
        </View>
      </View>
      <View className="gap-4">
        <PinPad disabled={padDisabled} onBackspace={onBackspace} onBiometric={onBiometric} onDigit={onDigit} />
        {footer ? <View className="items-center">{footer}</View> : null}
      </View>
    </View>
  );
}
