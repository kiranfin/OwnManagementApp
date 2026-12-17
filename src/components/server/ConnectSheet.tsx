import { useState } from "react";
import { View } from "react-native";
import { BulkServiceItem } from "../../api/server.api";
import { ServerView } from "../../types";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Text } from "../ui/Text";
import { ConnectAddressStep, ConnectTargetInput } from "./ConnectAddressStep";
import { ConnectBackendsStep } from "./ConnectBackendsStep";
import { ConnectCommandStep } from "./ConnectCommandStep";

const STEP_TITLES = ["Adresse", "Befehl", "Backends"] as const;

type Step = 1 | 2 | 3;

type ConnectSheetProps = {
  adding: boolean;
  /** Name and address of a started connection that is continued ("Befehl" on a waiting row). Null for a fresh one. */
  initial: ConnectTargetInput | null;
  onAdd: (serverId: string, items: BulkServiceItem[]) => void;
  onAddCustom: (serverId: string) => void;
  /** "Abbrechen" on a new connection: withdraw the command and close. For "Agent neu installieren" the sheet only closes. */
  onCancelConnect: (connectId: string) => void;
  /** Closing; the id is the connected server, once there is one. */
  onClose: (connectedServerId?: string) => void;
  /** Set for "Agent neu installieren": the command is bound to this server, there is no step 1 and 3. */
  server: { id: string; name: string } | null;
  servers: ServerView[];
  visible: boolean;
};

function StepBar({ step }: { step: Step }) {
  return (
    <View className="gap-2 px-5 pb-4">
      <View className="flex-row gap-1.5">
        {STEP_TITLES.map((title, index) => (
          <View className={`h-1 flex-1 rounded-full ${index < step ? "bg-accent" : "bg-line"}`} key={title} />
        ))}
      </View>
      <Text tone="muted" variant="caption">{`Schritt ${step} von ${STEP_TITLES.length}, ${STEP_TITLES[step - 1]}`}</Text>
    </View>
  );
}

/**
 * Three steps in one sheet: address, command, backends. "Agent neu installieren" skips straight to the command. The parent
 * gives it a new `key` for every opening, so each opening starts with fresh state and asks for a fresh command.
 */
export function ConnectSheet({ adding, initial, onAdd, onAddCustom, onCancelConnect, onClose, server, servers, visible }: ConnectSheetProps) {
  const [step, setStep] = useState<Step>(server || initial ? 2 : 1);
  const [target, setTarget] = useState<ConnectTargetInput | null>(initial);
  const [connected, setConnected] = useState<{ id: string; name: string } | null>(null);

  const close = () => onClose(connected?.id);
  const name = server?.name ?? target?.name ?? "";
  const commandTarget = server ? { serverId: server.id } : target;

  return (
    <BottomSheet onClose={close} title={server ? "Agent neu installieren" : "Server verbinden"} visible={visible}>
      {server ? null : <StepBar step={step} />}
      <BottomSheetScrollView contentContainerStyle={{ paddingBottom: 32, paddingHorizontal: 20 }}>
        {!visible ? null : step === 1 ? (
          <ConnectAddressStep
            initial={target}
            onSubmit={(input) => {
              setTarget(input);
              setStep(2);
            }}
          />
        ) : step === 2 && commandTarget ? (
          <ConnectCommandStep
            address={target?.address ?? null}
            name={name}
            onCancel={(connectId) => (server ? close() : onCancelConnect(connectId))}
            onNext={(reported) => {
              if (server) return onClose(reported.id);
              setConnected(reported);
              setStep(3);
            }}
            reconnect={Boolean(server)}
            target={commandTarget}
          />
        ) : connected ? (
          <ConnectBackendsStep
            adding={adding}
            onAdd={(items) => onAdd(connected.id, items)}
            onAddCustom={() => onAddCustom(connected.id)}
            onSkip={close}
            server={servers.find((entry) => entry.id === connected.id) ?? null}
            serverId={connected.id}
            serverName={connected.name}
          />
        ) : null}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
