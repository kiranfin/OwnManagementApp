import { useEffect, useState } from "react";
import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { ConnectStage } from "../../types";
import { formatTimeOfDay } from "../../utils/server";
import { stageRows, StageRow } from "../../utils/serverConnect";
import { AlertCircle, Check, Circle } from "../ui/icons";
import { Text } from "../ui/Text";
import { LoadingIndicator } from "../ui/LoadingIndicator";

type StageTimes = Partial<Record<ConnectStage, string>>;

/**
 * When this phone first saw each stage of one command. The backend only keeps the stage itself, so the times next to the
 * checklist are those of the app. A new command (new `connectId`) starts the list over.
 */
export function useStageTimes(connectId: string | null, stage: ConnectStage | undefined): StageTimes {
  const [seen, setSeen] = useState<{ connectId: string | null; times: StageTimes }>({ connectId, times: {} });

  useEffect(() => {
    setSeen((current) => {
      const times = current.connectId === connectId ? current.times : {};
      if (!stage || times[stage]) return current.connectId === connectId ? current : { connectId, times };
      return { connectId, times: { ...times, [stage]: new Date().toISOString() } };
    });
  }, [connectId, stage]);

  return seen.connectId === connectId ? seen.times : {};
}

function RowIcon({ state }: { state: StageRow["state"] }) {
  const tokens = useTokens();
  if (state === "done") return <Check color={tokens.successText} size={18} />;
  if (state === "failed") return <AlertCircle color={tokens.dangerText} size={18} />;
  if (state === "active") return <LoadingIndicator size="inline" />;
  return <Circle color={tokens.inkFaint} size={18} />;
}

type ConnectStagesProps = { expired: boolean; stage: ConnectStage; times: StageTimes };

/** The three rows under the command: started, installed, first values. */
export function ConnectStages({ expired, stage, times }: ConnectStagesProps) {
  const rows = stageRows(stage, times, expired);

  return (
    <View className="gap-3.5 rounded-md bg-surface-sunken p-3.5">
      {rows.map((row) => (
        <View className="flex-row items-start gap-3" key={row.key}>
          <View className="size-[18px] items-center justify-center pt-0.5">
            <RowIcon state={row.state} />
          </View>
          <View className="min-w-0 flex-1">
            <Text tone={row.state === "todo" ? "muted" : row.state === "failed" ? "danger" : "ink"} variant="labelS">
              {row.label}
            </Text>
            {row.note ? (
              <Text tone="muted" variant="caption">
                {row.note}
              </Text>
            ) : null}
          </View>
          {row.time ? (
            <Text tabular tone="muted" variant="caption">
              {formatTimeOfDay(row.time)}
            </Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}
