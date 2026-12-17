import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { ConnectPanel } from "./ConnectPanel";

type ConnectSheetProps = {
  onClose: () => void;
  onConnected: (server: { id: string; name: string }) => void;
  /** Set for "Neu verbinden". */
  server: { id: string; name: string } | null;
  visible: boolean;
};

/**
 * The plus button of the page and "Neu verbinden": the connect panel in a sheet. The panel is only mounted while the
 * sheet is open, so every opening asks for a fresh command.
 */
export function ConnectSheet({ onClose, onConnected, server, visible }: ConnectSheetProps) {
  return (
    <BottomSheet onClose={onClose} title={server ? `${server.name} neu verbinden` : "Server verbinden"} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ paddingBottom: 32, paddingHorizontal: 20 }}>
        {visible ? <ConnectPanel onConnected={onConnected} onDone={onClose} server={server} /> : null}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
