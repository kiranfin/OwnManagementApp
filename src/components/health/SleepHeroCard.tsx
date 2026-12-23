import { View } from "react-native";
import { SleepNight, SleepSource } from "../../types";
import { formatDuration, goalGapLabel, isoToClock, sleepTone } from "../../utils/sleep";
import { Moon } from "../ui/icons";
import { IconTile } from "../ui/ListGroup";
import { Tag } from "../ui/Tag";
import { Text } from "../ui/Text";

const SOURCE_LABEL: Record<SleepSource, string> = { HEALTH_CONNECT: "Uhr", MANUAL: "Eigene Zeiten", PHONE: "Handy" };
const TONE_TAG = { fair: "amber", good: "green", short: "red" } as const;
const TONE_TEXT = { fair: "Etwas kurz", good: "Gut geschlafen", short: "Zu wenig" } as const;

type SleepHeroCardProps = { goalMin: number; night: SleepNight; title: string };

/** Top card of the Nacht view: how long, against the goal, from when to when, and where the numbers come from. */
export function SleepHeroCard({ goalMin, night, title }: SleepHeroCardProps) {
  const tone = sleepTone(night.asleepMin, goalMin);

  return (
    <View accessibilityLabel={`${title}, ${formatDuration(night.asleepMin)} geschlafen`} className="gap-3 rounded-md border border-line bg-surface px-4 pb-4 pt-3.5">
      <View className="flex-row items-center gap-3">
        <IconTile icon={Moon} size={36} tone="night" />
        <Text className="flex-1" variant="h6">
          {title}
        </Text>
        <Tag label={SOURCE_LABEL[night.source]} tone="stone" />
      </View>
      <View className="flex-row items-end justify-between gap-3">
        <Text tabular variant="h1">
          {formatDuration(night.asleepMin)}
        </Text>
        <Tag label={TONE_TEXT[tone]} tone={TONE_TAG[tone]} />
      </View>
      <Text tone="soft" variant="bodyS">{`${goalGapLabel(night.asleepMin, goalMin)}, von ${isoToClock(night.bedAt)} bis ${isoToClock(night.wakeAt)}`}</Text>
      {night.confidence === "UNSURE" ? (
        <Text tone="muted" variant="caption">
          Du warst in der Nacht wohl kurz auf den Beinen, die Zeiten sind darum eine Schätzung.
        </Text>
      ) : null}
    </View>
  );
}
