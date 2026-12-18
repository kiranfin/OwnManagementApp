import { View } from "react-native";
import { ServiceInput, ServiceTestInput } from "../../api/server.api";
import { DiscoveredService, HealthCheckResult, MonitoredService, ServerView } from "../../types";
import { isServiceKind } from "../../utils/checkKinds";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Chip, ChipRow } from "../ui/Chip";
import { Field } from "../ui/Field";
import { Text } from "../ui/Text";
import { BackendAdvanced } from "./BackendAdvanced";
import { BackendTestLine } from "./BackendTestLine";
import { CheckKindTiles } from "./CheckKindTiles";
import { CheckTargetFields } from "./CheckTargetFields";
import { BackendFormPrefill, useBackendForm } from "./useBackendForm";

type BackendFormSheetProps = {
  /** Found services of the chosen server, offered as chips while adding. */
  discovered: DiscoveredService[];
  /** Server that is preselected when adding a backend. */
  defaultServerId: string;
  /** Adding from a server page: the server is fixed, there are no "Läuft auf" chips. */
  serverLocked?: boolean;
  /** The server is picked from these, a single server needs no picker. */
  servers: ServerView[];
  /** Reports the chosen server so the page can load its finds. */
  onServerChange: (serverId: string) => void;
  onClose: () => void;
  onSave: (input: ServiceInput) => void;
  onTest: (input: ServiceTestInput) => void;
  prefill: BackendFormPrefill | null;
  saving: boolean;
  /** Set when editing an existing backend. */
  service: MonitoredService | null;
  testError: Error | null;
  testResult: HealthCheckResult | null;
  testing: boolean;
  visible: boolean;
};

function findLabel(item: DiscoveredService) {
  return item.port != null ? `${item.name}, Port ${item.port}` : item.name;
}

/**
 * Add or edit a backend: the type as four tiles (fixed while editing), found services of that type as chips, name,
 * the target fields of the type (tested by themselves when a field is left), the rarely needed settings folded, one
 * button. Mount it with a new `key` per opening, the initial values are read once.
 */
export function BackendFormSheet({
  defaultServerId,
  discovered,
  onClose,
  onSave,
  onServerChange,
  onTest,
  prefill,
  saving,
  serverLocked = false,
  servers,
  service,
  testError,
  testResult,
  testing,
  visible
}: BackendFormSheetProps) {
  const form = useBackendForm({ defaultServerId, onServerChange, onTest, prefill, service });
  const server = servers.find((entry) => entry.id === form.serverId);
  const finds = discovered.filter((item) => item.kind === form.kind || (isServiceKind(item.kind) && isServiceKind(form.kind)));
  const canSave = form.name.trim().length > 0 && form.valid && !saving;

  return (
    <BottomSheet onClose={onClose} title={service ? "Backend bearbeiten" : "Backend hinzufügen"} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 16, paddingBottom: 32, paddingHorizontal: 20 }}>
        {servers.length > 1 && !serverLocked ? (
          <View className="gap-2">
            <Text tone="soft" variant="labelS">
              Läuft auf
            </Text>
            <ChipRow>
              {servers.map((option) => (
                <Chip active={form.serverId === option.id} key={option.id} label={option.name} onPress={() => form.pickServer(option.id)} />
              ))}
            </ChipRow>
          </View>
        ) : null}

        {service ? null : <CheckKindTiles kind={form.kind} onChange={form.setKind} />}

        {!service && finds.length ? (
          <View className="gap-2">
            <Text tone="soft" variant="labelS">{`Auf ${server?.name ?? "dem Server"} gefunden, antippen zum Übernehmen`}</Text>
            <ChipRow>
              {finds.map((item) => (
                <Chip active={form.pickedKey === item.key} key={item.key} label={findLabel(item)} onPress={() => form.adopt(item)} />
              ))}
            </ChipRow>
          </View>
        ) : null}

        <Field label="Name" maxLength={60} onChangeText={form.setName} placeholder="z. B. TT Tracker" value={form.name} />

        <View className="gap-3">
          <CheckTargetFields
            draft={form.draft}
            kind={form.kind}
            onBlur={form.testOnBlur}
            onChange={form.setDraft}
            onKindChange={service ? null : form.setKind}
          />
          <BackendTestLine
            error={form.showsResult ? testError : null}
            kind={form.kind}
            result={form.showsResult ? testResult : null}
            serverName={server?.name ?? "dem Server"}
            testing={form.showsResult && testing}
          />
        </View>

        <BackendAdvanced
          expect={form.expect}
          kind={form.kind}
          onExpectChange={form.setExpect}
          onOptionsChange={form.setOptions}
          onTimeoutChange={form.setTimeoutMs}
          options={form.options}
          timeoutMs={form.timeoutMs}
        />

        <Button disabled={!canSave} loading={saving} onPress={() => onSave(form.toInput())}>
          {service ? "Speichern" : "Hinzufügen"}
        </Button>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
