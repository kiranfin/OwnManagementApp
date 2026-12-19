import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { haptic } from "../../utils/haptics";
import { Delete, Fingerprint } from "../ui/icons";
import { Text } from "../ui/Text";

const DIGIT_ROWS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"]
];

type PinPadProps = {
  disabled?: boolean;
  onBackspace: () => void;
  /** The fingerprint key. Left out (an empty slot) when the phone cannot do it or the person did not switch it on. */
  onBiometric?: () => void;
  onDigit: (digit: string) => void;
};

const KEY = "h-16 flex-1 items-center justify-center rounded-md";

function DigitKey({ digit, disabled, onDigit }: { digit: string; disabled?: boolean; onDigit: (digit: string) => void }) {
  return (
    <Pressable
      accessibilityLabel={digit}
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      className={`${KEY} border border-line bg-surface active:opacity-70 ${disabled ? "opacity-40" : ""}`}
      disabled={disabled}
      onPress={() => {
        haptic.tick();
        onDigit(digit);
      }}
    >
      <Text variant="h3">{digit}</Text>
    </Pressable>
  );
}

/** Numeric pad for the PIN: three rows of digits, then fingerprint, zero and delete. Keys are 64 high, well over the 44 minimum. */
export function PinPad({ disabled, onBackspace, onBiometric, onDigit }: PinPadProps) {
  const tokens = useTokens();

  return (
    <View className="w-full max-w-[320px] gap-3 self-center">
      {DIGIT_ROWS.map((row) => (
        <View className="flex-row gap-3" key={row[0]}>
          {row.map((digit) => (
            <DigitKey digit={digit} disabled={disabled} key={digit} onDigit={onDigit} />
          ))}
        </View>
      ))}
      <View className="flex-row gap-3">
        {onBiometric ? (
          <Pressable
            accessibilityLabel="Mit Fingerabdruck entsperren"
            accessibilityRole="button"
            className={`${KEY} bg-tag-teal active:opacity-70 ${disabled ? "opacity-40" : ""}`}
            disabled={disabled}
            onPress={onBiometric}
          >
            <Fingerprint color={tokens.tagTealText} size={26} />
          </Pressable>
        ) : (
          <View className="flex-1" />
        )}
        <DigitKey digit="0" disabled={disabled} onDigit={onDigit} />
        <Pressable
          accessibilityLabel="Letzte Ziffer löschen"
          accessibilityRole="button"
          className={`${KEY} active:opacity-70 ${disabled ? "opacity-40" : ""}`}
          disabled={disabled}
          onPress={() => {
            haptic.tick();
            onBackspace();
          }}
        >
          <Delete color={tokens.ink} size={26} />
        </Pressable>
      </View>
    </View>
  );
}
