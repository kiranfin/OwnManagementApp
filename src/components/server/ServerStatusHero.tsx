import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { ServerOverview } from "../../types";
import { heroCount, heroTone, overviewSentence, uptimeLabel } from "../../utils/server";
import { Text } from "../ui/Text";

const BOX = { danger: "bg-danger-soft", success: "bg-success-soft", warning: "bg-warning-soft" } as const;
const TEXT = { danger: "danger", success: "success", warning: "warning" } as const;

/** Big count of online backends, one sentence about the state and the 30 day strip. The tone follows the worst state. */
export function ServerStatusHero({ overview }: { overview: ServerOverview }) {
  const tokens = useTokens();
  const tone = heroTone(overview.summary);
  const dayColor = { fail: tokens.danger, none: tokens.line, ok: tokens.success, slow: tokens.warning } as const;
  const count = heroCount(overview.summary);

  return (
    <View accessible accessibilityLabel={`${count} Backends online. ${overviewSentence(overview)}`} className={`gap-3.5 rounded-md px-4.5 pb-4 pt-4.5 ${BOX[tone]}`}>
      <View className="flex-row items-end gap-3.5">
        <Text tabular tone={TEXT[tone]} variant="numeral">
          {count}
        </Text>
        <Text className="pb-1" tone={TEXT[tone]} variant="h6">
          {"Backends\nonline"}
        </Text>
      </View>
      <Text tone={TEXT[tone]} variant="body">
        {overviewSentence(overview)}
      </Text>
      <View className="gap-1.5">
        <View accessibilityElementsHidden className="h-[22px] flex-row gap-[3px]" importantForAccessibility="no-hide-descendants">
          {overview.days.map((day) => (
            <View className="flex-1 rounded-[3px]" key={day.day} style={{ backgroundColor: dayColor[day.state] }} />
          ))}
        </View>
        <View className="flex-row justify-between">
          <Text tone={TEXT[tone]} variant="caption">
            Vor 30 Tagen
          </Text>
          <Text tabular tone={TEXT[tone]} variant="caption">
            {uptimeLabel(overview.days)}
          </Text>
          <Text tone={TEXT[tone]} variant="caption">
            Heute
          </Text>
        </View>
      </View>
    </View>
  );
}
