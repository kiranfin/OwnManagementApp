import { View } from "react-native";
import type { Tokens } from "../../theme/palette";
import { useTokens } from "../../theme/useTokens";
import { MonitoredService } from "../../types";

export function checkColor(state: "ok" | "slow" | "fail", tokens: Tokens) {
  if (state === "ok") return tokens.success;
  if (state === "slow") return tokens.warning;
  return tokens.danger;
}

/** The last `length` checks, oldest left. Missing checks (new backend or gone agent) stay grey. */
export function CheckStrip({ length, service }: { length: number; service: Pick<MonitoredService, "recent" | "status"> }) {
  const tokens = useTokens();
  const recent = service.status === "unknown" ? [] : service.recent.slice(-length);
  const empty = Array.from({ length: length - recent.length });

  return (
    <View accessibilityElementsHidden className="h-4 flex-1 flex-row gap-0.5" importantForAccessibility="no-hide-descendants">
      {empty.map((_, index) => (
        <View className="flex-1 rounded-[2px] bg-surface-sunken" key={`empty-${index}`} />
      ))}
      {recent.map((check) => (
        <View className="flex-1 rounded-[2px]" key={check.checkedAt} style={{ backgroundColor: checkColor(check.state, tokens) }} />
      ))}
    </View>
  );
}
