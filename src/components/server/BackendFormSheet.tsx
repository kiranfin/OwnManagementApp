import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { ServiceInput, ServiceTestInput } from "../../api/server.api";
import { useTokens } from "../../theme/useTokens";
import { DiscoveredService, HealthCheckResult, MonitoredService, ServerView, ServiceExpect } from "../../types";
import { formatMs } from "../../utils/server";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Chip, ChipRow } from "../ui/Chip";
import { Field } from "../ui/Field";
import { AlertCircle, Check } from "../ui/icons";
import { Text } from "../ui/Text";
import { SectionTitle } from "../ui/Typography";
import { discoveredMeta } from "./DiscoveredList";

const EXPECT_OPTIONS: { id: ServiceExpect; label: string }[] = [
  { id: "2xx", label: "Jeder 2xx Status" },
  { id: "200", label: "Nur 200" },
  { id: "json", label: "status: ok im JSON" }
];

const TIMEOUT_OPTIONS = [3000, 5000, 10000];

export type BackendFormPrefill = { name: string; healthUrl: string; serverId: string; source: "manual" | "discovered" };

type BackendFormSheetProps = {
  /** Found ports of the chosen server, offered while adding. */
  discovered: DiscoveredService[];
  /** Server that is preselected when adding a backend (the one selected on the page). */
  defaultServerId: string;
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

function isValidUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Add or edit a backend. Mount it with a new `key` per opening, the initial values are read once.
 */
export function BackendFormSheet({
  defaultServerId,
  discovered,
  onClose,
  onServerChange,
  onSave,
  onTest,
  prefill,
  saving,
  servers,
  service,
  testError,
  testResult,
  testing,
  visible
}: BackendFormSheetProps) {
  const tokens = useTokens();
  const [name, setName] = useState(service?.name ?? prefill?.name ?? "");
  const [healthUrl, setHealthUrl] = useState(service?.healthUrl ?? prefill?.healthUrl ?? "");
  const [expect, setExpect] = useState<ServiceExpect>(service?.expect ?? "2xx");
  const [timeoutMs, setTimeoutMs] = useState(service?.timeoutMs ?? 5000);
  const [source, setSource] = useState<"manual" | "discovered">(prefill?.source ?? "manual");
  const [tested, setTested] = useState(false);
  const [serverId, setServerId] = useState(service?.serverId ?? prefill?.serverId ?? defaultServerId);
  const server = servers.find((entry) => entry.id === serverId);

  const urlValid = isValidUrl(healthUrl.trim());
  const canSave = name.trim().length > 0 && urlValid && !saving;

  const test = () => {
    setTested(true);
    onTest({ expect, healthUrl: healthUrl.trim(), serverId, timeoutMs });
  };

  const adopt = (item: DiscoveredService) => {
    setName(item.name);
    setHealthUrl(item.suggestedUrl);
    setSource("discovered");
    setTested(false);
  };

  return (
    <BottomSheet onClose={onClose} title={service ? "Backend bearbeiten" : "Backend hinzufügen"} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 16, paddingBottom: 32, paddingHorizontal: 20 }}>
        <Field label="Name" maxLength={60} onChangeText={setName} placeholder="z. B. TT Tracker" value={name} />
        {servers.length > 1 ? (
          <View className="gap-2">
            <Text tone="soft" variant="labelS">
              Läuft auf
            </Text>
            <ChipRow>
              {servers.map((option) => (
                <Chip
                  active={serverId === option.id}
                  key={option.id}
                  label={option.name}
                  onPress={() => {
                    setServerId(option.id);
                    setTested(false);
                    onServerChange(option.id);
                  }}
                />
              ))}
            </ChipRow>
          </View>
        ) : null}
        <Field
          autoCapitalize="none"
          autoCorrect={false}
          inputMode="url"
          keyboardType="url"
          label="Health-URL"
          onChangeText={(value) => {
            setHealthUrl(value);
            setTested(false);
          }}
          helper={`Der Agent auf ${server?.name ?? "dem Server"} prüft die URL, localhost geht also.`}
          placeholder="http://127.0.0.1:3001/api/health"
          value={healthUrl}
        />

        <View className="gap-2">
          <Text tone="soft" variant="labelS">
            Gilt als online bei
          </Text>
          <ChipRow>
            {EXPECT_OPTIONS.map((option) => (
              <Chip active={expect === option.id} key={option.id} label={option.label} onPress={() => setExpect(option.id)} />
            ))}
          </ChipRow>
        </View>

        <View className="gap-2">
          <Text tone="soft" variant="labelS">
            Timeout
          </Text>
          <ChipRow>
            {TIMEOUT_OPTIONS.map((option) => (
              <Chip active={timeoutMs === option} key={option} label={`${option / 1000} s`} onPress={() => setTimeoutMs(option)} />
            ))}
          </ChipRow>
        </View>

        {tested && testing ? (
          <View className="flex-row items-center gap-2.5 rounded-sm bg-surface-sunken px-3.5 py-2.5">
            <ActivityIndicator color={tokens.accentText} />
            <Text tone="soft" variant="labelS">
              Wird geprüft
            </Text>
          </View>
        ) : null}
        {tested && !testing && testResult ? (
          <View className={`flex-row items-center gap-2.5 rounded-sm px-3.5 py-2.5 ${testResult.ok ? "bg-success-soft" : "bg-danger-soft"}`}>
            {testResult.ok ? <Check color={tokens.successText} size={18} /> : <AlertCircle color={tokens.dangerText} size={18} />}
            <View className="min-w-0 flex-1 gap-px">
              <Text tone={testResult.ok ? "success" : "danger"} variant="labelS">
                {testResult.ok ? `${testResult.statusCode} OK in ${formatMs(testResult.latencyMs ?? 0)}` : testResult.error ?? "Fehlgeschlagen"}
              </Text>
              {testResult.bodyPreview ? (
                <Text numberOfLines={2} style={{ fontFamily: "monospace" }} variant="caption">
                  {testResult.bodyPreview}
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}
        {tested && !testing && testError ? (
          <View className="flex-row items-center gap-2.5 rounded-sm bg-danger-soft px-3.5 py-2.5">
            <AlertCircle color={tokens.dangerText} size={18} />
            <Text className="flex-1" tone="danger" variant="labelS">
              {testError.message}
            </Text>
          </View>
        ) : null}

        {!service && discovered.length ? (
          <View className="gap-2">
            <SectionTitle>Auf dem Server gefunden</SectionTitle>
            <View className="rounded-md bg-paper px-3">
              {discovered.map((item, index) => (
                <View className={`min-h-[60px] flex-row items-center gap-3 py-2 ${index > 0 ? "border-t border-line" : ""}`} key={item.key}>
                  <View className="min-w-0 flex-1 gap-0.5">
                    <Text numberOfLines={1} variant="labelS">
                      {item.name}
                    </Text>
                    <Text numberOfLines={2} tone={item.healthPath ? "success" : "muted"} variant="caption">
                      {discoveredMeta(item)}
                    </Text>
                  </View>
                  <Button onPress={() => adopt(item)} size="sm" variant="secondary">
                    {item.healthPath ? "Übernehmen" : "Port nutzen"}
                  </Button>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View className="mt-1 flex-row gap-2">
          <Button disabled={!urlValid} loading={testing} onPress={test} style={{ flex: 1 }} variant="secondary">
            Testen
          </Button>
          <Button
            disabled={!canSave}
            loading={saving}
            onPress={() => onSave({ expect, healthUrl: healthUrl.trim(), name: name.trim(), serverId, source, timeoutMs })}
            style={{ flex: 1 }}
          >
            Speichern
          </Button>
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
