import { ActivityIndicator, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { CheckKind, HealthCheckResult } from "../../types";
import { testHint, testResultText } from "../../utils/serviceText";
import { Text } from "../ui/Text";

type BackendTestLineProps = {
  error: Error | null;
  kind: CheckKind;
  result: HealthCheckResult | null;
  serverName: string;
  testing: boolean;
};

/** The line under the target fields: what the automatic test found, or what the agent will do with the target. */
export function BackendTestLine({ error, kind, result, serverName, testing }: BackendTestLineProps) {
  const tokens = useTokens();

  if (testing) {
    return (
      <View className="flex-row items-center gap-2">
        <ActivityIndicator color={tokens.accentText} size="small" />
        <Text tone="muted" variant="bodyS">
          Wird geprüft
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <Text tone="danger" variant="bodyS">
        {error.message}
      </Text>
    );
  }

  if (result) {
    return (
      <View className="gap-1">
        <Text tone={result.ok ? "success" : "danger"} variant="bodyS">
          {testResultText(kind, result)}
        </Text>
        {kind === "http" && result.bodyPreview ? (
          <Text numberOfLines={2} style={{ fontFamily: "monospace" }} tone="muted" variant="caption">
            {result.bodyPreview}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <Text tone="muted" variant="bodyS">
      {testHint(kind, serverName)}
    </Text>
  );
}
