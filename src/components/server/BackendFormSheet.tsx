import { useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { ServiceInput, ServiceTestInput } from "../../api/server.api";
import { useTokens } from "../../theme/useTokens";
import { DiscoveredService, HealthCheckResult, MonitoredService, ServerView, ServiceExpect } from "../../types";
import { formatMs } from "../../utils/server";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Chip, ChipRow } from "../ui/Chip";
import { Field } from "../ui/Field";
import { ChevronDown } from "../ui/icons";
import { Text } from "../ui/Text";

const EXPECT_OPTIONS: { id: ServiceExpect; label: string }[] = [
  { id: "2xx", label: "Jeder 2xx Status" },
  { id: "200", label: "Nur 200" },
  { id: "json", label: "status: ok im JSON" }
];

const TIMEOUT_OPTIONS = [3000, 5000, 10000];

export type BackendFormPrefill = { name: string; healthUrl: string; serverId: string; source: "manual" | "discovered" };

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

function isValidUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** The line under the URL field: what the automatic test found, or what the check will do. */
function TestLine({ error, result, serverName, testing }: { error: Error | null; result: HealthCheckResult | null; serverName: string; testing: boolean }) {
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
          {result.ok ? `Antwortet: ${result.statusCode} OK in ${formatMs(result.latencyMs ?? 0)}` : (result.error ?? "Keine Antwort")}
        </Text>
        {result.bodyPreview ? (
          <Text numberOfLines={2} style={{ fontFamily: "monospace" }} tone="muted" variant="caption">
            {result.bodyPreview}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <Text tone="muted" variant="bodyS">{`Der Agent auf ${serverName} prüft die URL, localhost geht also.`}</Text>
  );
}

/**
 * Add or edit a backend: found services as chips on top, name, health URL (tested by itself when the field is left),
 * the rarely needed settings folded, one button. Mount it with a new `key` per opening, the initial values are read once.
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
  serverLocked = false,
  servers,
  service,
  testError,
  testResult,
  testing,
  visible
}: BackendFormSheetProps) {
  const [name, setName] = useState(service?.name ?? prefill?.name ?? "");
  const [healthUrl, setHealthUrl] = useState(service?.healthUrl ?? prefill?.healthUrl ?? "");
  const [expect, setExpect] = useState<ServiceExpect>(service?.expect ?? "2xx");
  const [timeoutMs, setTimeoutMs] = useState(service?.timeoutMs ?? 5000);
  const [source, setSource] = useState<"manual" | "discovered">(prefill?.source ?? "manual");
  const [serverId, setServerId] = useState(service?.serverId ?? prefill?.serverId ?? defaultServerId);
  const [pickedKey, setPickedKey] = useState<string | null>(null);
  const [advanced, setAdvanced] = useState(false);
  /** The URL the shown test result belongs to. A changed URL hides the result until the field is left again. */
  const [testedUrl, setTestedUrl] = useState<string | null>(null);
  const tokens = useTokens();
  const server = servers.find((entry) => entry.id === serverId);

  const trimmedUrl = healthUrl.trim();
  const urlValid = isValidUrl(trimmedUrl);
  const canSave = name.trim().length > 0 && urlValid && !saving;
  const showResult = testedUrl === trimmedUrl;

  const test = (url: string) => {
    setTestedUrl(url);
    onTest({ expect, healthUrl: url, serverId, timeoutMs });
  };

  const adopt = (item: DiscoveredService) => {
    setName(item.name);
    setHealthUrl(item.suggestedUrl);
    setSource("discovered");
    setPickedKey(item.key);
    test(item.suggestedUrl);
  };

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
                <Chip
                  active={serverId === option.id}
                  key={option.id}
                  label={option.name}
                  onPress={() => {
                    setServerId(option.id);
                    setTestedUrl(null);
                    setPickedKey(null);
                    onServerChange(option.id);
                  }}
                />
              ))}
            </ChipRow>
          </View>
        ) : null}

        {!service && discovered.length ? (
          <View className="gap-2">
            <Text tone="soft" variant="labelS">{`Auf ${server?.name ?? "dem Server"} gefunden, antippen zum Übernehmen`}</Text>
            <ChipRow>
              {discovered.map((item) => (
                <Chip active={pickedKey === item.key} key={item.key} label={`${item.name}, Port ${item.port}`} onPress={() => adopt(item)} />
              ))}
            </ChipRow>
          </View>
        ) : null}

        <Field label="Name" maxLength={60} onChangeText={setName} placeholder="z. B. TT Tracker" value={name} />

        <View className="gap-2">
          <Field
            autoCapitalize="none"
            autoCorrect={false}
            inputMode="url"
            keyboardType="url"
            label="Health-URL"
            onBlur={() => {
              if (urlValid && testedUrl !== trimmedUrl) test(trimmedUrl);
            }}
            onChangeText={setHealthUrl}
            placeholder="http://127.0.0.1:3001/api/health"
            value={healthUrl}
          />
          <TestLine
            error={showResult ? testError : null}
            result={showResult ? testResult : null}
            serverName={server?.name ?? "dem Server"}
            testing={showResult && testing}
          />
        </View>

        <View className="rounded-md bg-paper">
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: advanced }}
            className="min-h-14 flex-row items-center gap-3 px-3.5 py-2.5 active:opacity-70"
            onPress={() => setAdvanced((current) => !current)}
          >
            <View className="min-w-0 flex-1">
              <Text variant="labelS">Erweitert</Text>
              <Text tone="muted" variant="caption">{`Online ${EXPECT_OPTIONS.find((option) => option.id === expect)?.label.toLowerCase()}, Timeout ${timeoutMs / 1000} s`}</Text>
            </View>
            <View style={{ transform: [{ rotate: advanced ? "180deg" : "0deg" }] }}>
              <ChevronDown color={tokens.inkMuted} size={18} />
            </View>
          </Pressable>
          {advanced ? (
            <View className="gap-4 px-3.5 pb-4">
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
            </View>
          ) : null}
        </View>

        <Button
          disabled={!canSave}
          loading={saving}
          onPress={() => onSave({ expect, healthUrl: trimmedUrl, name: name.trim(), serverId, source, timeoutMs })}
        >
          {service ? "Speichern" : "Hinzufügen"}
        </Button>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
