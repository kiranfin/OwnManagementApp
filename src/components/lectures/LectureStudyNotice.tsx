import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { LectureConnection } from "../../types";
import { Button } from "../ui/Button";
import { TriangleAlert } from "../ui/icons";
import { StaleNotice } from "../ui/StaleNotice";
import { Text } from "../ui/Text";

type LectureStudyNoticeProps = {
  connection: LectureConnection;
  onReconnect: () => void;
  onRetry: () => void;
  retrying: boolean;
};

/**
 * What went wrong with the last question to Study. Not reaching it is the quiet stale line, a refused key or an answer
 * the app cannot read needs the user.
 */
export function LectureStudyNotice({ connection, onReconnect, onRetry, retrying }: LectureStudyNoticeProps) {
  const tokens = useTokens();
  const { lastError, lastSuccessAt } = connection;
  if (!lastError) return null;

  if (lastError.code === "unreachable" || lastError.code === "rate_limited") {
    const since = lastSuccessAt ? Date.parse(lastSuccessAt) : 0;
    return <StaleNotice query={{ dataUpdatedAt: since, isError: true, isFetching: retrying, refetch: onRetry }} />;
  }

  return (
    <View accessibilityLiveRegion="polite" className="min-h-12 flex-row items-center gap-2.5 rounded-md bg-warning-soft px-4 py-2">
      <TriangleAlert color={tokens.warningText} size={18} />
      <Text className="flex-1" tone="warning" variant="labelS">
        {lastError.message}
      </Text>
      {lastError.code === "unauthorized" ? (
        <Button onPress={onReconnect} size="sm">
          Neu verbinden
        </Button>
      ) : null}
    </View>
  );
}
