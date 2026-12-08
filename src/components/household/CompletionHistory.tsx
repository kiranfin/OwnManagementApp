import { useState } from "react";
import { Pressable, View } from "react-native";
import { useHouseholdCompletions } from "../../hooks/useHouseholdCompletions";
import { useAuthStore } from "../../store/auth.store";
import { completionTimeText, personName } from "../../utils/people";
import { Button } from "../ui/Button";
import { LoadingIndicator } from "../ui/LoadingIndicator";
import { Text } from "../ui/Text";
import { PersonBadge } from "./PersonBadge";

/** Entries shown before "Alle anzeigen". */
const PREVIEW_COUNT = 3;

/** Who finished a routine and when, newest first. Three entries, "Alle anzeigen" opens the rest page by page. */
export function CompletionHistory({ taskId }: { taskId: string }) {
  const myId = useAuthStore((state) => state.user?.id);
  const [showAll, setShowAll] = useState(false);
  const history = useHouseholdCompletions(taskId, true);
  const { completions } = history;
  const shown = showAll ? completions : completions.slice(0, PREVIEW_COUNT);
  const more = completions.length > PREVIEW_COUNT || history.hasNextPage;

  return (
    <View className="gap-1">
      <View className="flex-row items-center justify-between">
        <Text variant="h6">Verlauf</Text>
        {more && !showAll ? (
          <Pressable accessibilityRole="button" className="min-h-11 justify-center active:opacity-60" onPress={() => setShowAll(true)}>
            <Text tone="accent" variant="labelS">
              Alle anzeigen
            </Text>
          </Pressable>
        ) : null}
      </View>

      {history.isPending ? <LoadingIndicator /> : null}
      {history.isError ? (
        <Text tone="muted" variant="bodyS">
          Der Verlauf konnte nicht geladen werden.
        </Text>
      ) : null}
      {history.isSuccess && completions.length === 0 ? (
        <Text tone="muted" variant="bodyS">
          Noch nicht erledigt.
        </Text>
      ) : null}

      {shown.map((completion, index) => (
        <View className={`h-11 flex-row items-center gap-2.5 ${index < shown.length - 1 ? "border-b border-line" : ""}`} key={completion.id}>
          {completion.user ? <PersonBadge mine={completion.user.id === myId} person={completion.user} /> : <View className="size-6" />}
          <Text className="flex-1" numberOfLines={1} variant="body">
            {completion.user ? (completion.user.id === myId ? "Du" : personName(completion.user, myId)) : "Unbekannt"}
          </Text>
          <Text tone="muted" variant="bodyS">
            {completionTimeText(completion.completedAt)}
          </Text>
        </View>
      ))}

      {showAll && history.hasNextPage ? (
        <Button loading={history.isFetchingNextPage} onPress={() => void history.fetchNextPage()} size="sm" variant="secondary">
          Mehr laden
        </Button>
      ) : null}
    </View>
  );
}
