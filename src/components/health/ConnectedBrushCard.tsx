import { View } from "react-native";
import type { BrushStatus } from "../../../modules/toothbrush";
import { brushProtocol, isSupportedProtocol } from "../../utils/brushRecord";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { NoticePanel } from "../ui/NoticePanel";
import { Text } from "../ui/Text";
import { ToothIcon } from "../ui/ToothIcon";
import { UNSUPPORTED_BRUSH_TEXT } from "./BrushConnectCard";
import { fetchedText } from "./brushingText";

type ConnectedBrushCardProps = {
  fetching: boolean;
  onRead: () => void;
  status: BrushStatus;
};

/** The connected brush: battery and last read, and reading it now. */
export function ConnectedBrushCard({ fetching, onRead, status }: ConnectedBrushCardProps) {
  const battery = status.battery === null ? "" : `Akku ${status.battery} %, `;
  // An empty info means the brush was not read yet, only a read one can be judged.
  const unsupported = status.info !== "" && !isSupportedProtocol(brushProtocol(status.info));

  return (
    <View className="gap-4">
      {unsupported ? <NoticePanel icon={ToothIcon} message={UNSUPPORTED_BRUSH_TEXT} title="Noch nicht unterstützt" /> : null}
      <ListGroup>
        <ListRow icon={ToothIcon} iconTone="teal" subtitle={`${battery}${fetchedText(status.lastFetchAt)}`} title={status.name} />
        <ListRow
          onPress={fetching ? undefined : onRead}
          right={
            <Text tone={fetching ? "muted" : "accent"} variant="labelS">
              {fetching ? "Läuft" : "Los"}
            </Text>
          }
          title="Jetzt abholen"
        />
      </ListGroup>
    </View>
  );
}
