import { View } from "react-native";
import { useCoc } from "../../hooks/useCoc";
import { useTokens } from "../../theme/useTokens";
import { attackPlan, CocSummary, CocWarSummary } from "../../utils/coc";
import { Star, Swords } from "../ui/icons";
import { LoadingLine } from "../ui/LoadingLine";
import { Text } from "../ui/Text";
import { TodayWidget, TodayWidgetHeader, todayWidgetText } from "../today/TodayWidget";

const TONE = "amber";
const TEXT = todayWidgetText[TONE];

/** Bottom line in a war: the open attacks as small dashed rings, otherwise the phase. */
function WarFooter({ war }: { war: CocWarSummary }) {
  const plan = war.phase === "inWar" ? attackPlan(war) : null;
  const open = plan?.slots.filter((slot) => slot === "open").length ?? 0;

  return (
    <View className="flex-row items-center gap-1.5">
      {Array.from({ length: open }, (_, index) => (
        <View className="size-3 rounded-full border-2 border-dashed border-tag-amber-text" key={index} />
      ))}
      <Text className={`${TEXT} min-w-0 flex-1`} numberOfLines={1} variant="labelS">
        {plan?.title ?? war.phaseLabel}
      </Text>
    </View>
  );
}

function WarBody({ war }: { war: CocWarSummary }) {
  const tokens = useTokens();

  if (war.phase === "preparation") {
    return (
      <View>
        <Text className={TEXT} numberOfLines={1} variant="h4">
          {war.opponent.name}
        </Text>
        <Text className={TEXT} numberOfLines={2} tabular variant="bodyS">
          {[war.roundLabel, war.countdown].filter(Boolean).join(", ")}
        </Text>
      </View>
    );
  }

  return (
    <View>
      <View className="flex-row items-center gap-1.5">
        <Star color={tokens.tagAmberText} fill={tokens.tagAmberText} size={20} />
        <Text className={TEXT} tabular variant="h2">
          {war.stars}
        </Text>
      </View>
      <Text className={TEXT} numberOfLines={2} tabular variant="bodyS">
        {war.countdown ? `${war.phaseLabel}, ${war.countdown}` : war.phaseLabel}
      </Text>
    </View>
  );
}

function ProfileBody({ profile }: { profile: CocSummary["profile"] }) {
  return (
    <View>
      <Text className={TEXT} tabular variant="h3">
        Rathaus {profile.townHall}
      </Text>
      <Text className={TEXT} numberOfLines={2} tabular variant="bodyS">
        {[`${profile.trophies.toLocaleString("de-DE")} Trophäen`, profile.leagueName].filter(Boolean).join(", ")}
      </Text>
    </View>
  );
}

/**
 * Clash of Clans tile on Heute, half width: stars and open attacks on the battle day, the opponent in preparation,
 * otherwise Rathaus and trophies. Renders nothing while the module is not set up or the profile is not loaded.
 */
export function TodayCocWidget({ onPress }: { onPress: () => void }) {
  const { player, summary, war } = useCoc();

  if (!summary) return null;
  const warLoading = Boolean(player.data?.clan) && war.isPending;
  const { profile } = summary;
  const label = summary.war ? `Clash of Clans: ${summary.war.phaseLabel}, Sterne ${summary.war.stars}` : `Clash of Clans: Rathaus ${profile.townHall}, ${profile.trophies} Trophäen`;

  return (
    <TodayWidget accessibilityLabel={label} onPress={onPress} size="half" tone={TONE}>
      <TodayWidgetHeader icon={Swords} title="Clash of Clans" tone={TONE} />
      {summary.war ? (
        <>
          <WarBody war={summary.war} />
          <WarFooter war={summary.war} />
        </>
      ) : (
        <>
          <ProfileBody profile={profile} />
          {warLoading && !war.isError ? (
            <LoadingLine className={TEXT} label="Lädt" variant="labelS" />
          ) : (
            <Text className={TEXT} variant="labelS">
              {war.isError ? "Krieg nicht ladbar" : "Kein Krieg"}
            </Text>
          )}
        </>
      )}
    </TodayWidget>
  );
}
