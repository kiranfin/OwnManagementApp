import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { ServiceInput, ServiceTestInput } from "../../api/server.api";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { DiscoveredService, HealthCheckResult, MonitoredService, ServiceExpect } from "../../types";
import { formatMs } from "../../utils/server";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Field } from "../ui/Field";
import { AlertCircle, Check } from "../ui/icons";
import { Button } from "../ui/Button";
import { SectionTitle } from "../ui/Typography";
import { discoveredMeta } from "./BackendList";
import { fonts } from "../../theme/fonts";

const EXPECT_OPTIONS: { id: ServiceExpect; label: string }[] = [
  { id: "2xx", label: "Jeder 2xx Status" },
  { id: "200", label: "Nur 200" },
  { id: "json", label: "status: ok im JSON" }
];

const TIMEOUT_OPTIONS = [3000, 5000, 10000];

export type BackendFormPrefill = { name: string; healthUrl: string; source: "manual" | "discovered" };

type BackendFormSheetProps = {
  discovered: DiscoveredService[];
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

/** Chip for choices inside a sheet: inactive chips use the input color so they stand out from the sheet. */
function OptionChip({ active, label, onPress }: { active: boolean; label: string; onPress: () => void }) {
  const colors = useThemeColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [styles.option, { backgroundColor: active ? colors.text : colors.input }, pressed && styles.pressed]}
    >
      <Text style={[styles.optionLabel, { color: active ? colors.card : colors.textSoft }]}>{label}</Text>
    </Pressable>
  );
}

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
  discovered,
  onClose,
  onSave,
  onTest,
  prefill,
  saving,
  service,
  testError,
  testResult,
  testing,
  visible
}: BackendFormSheetProps) {
  const colors = useThemeColors();
  const [name, setName] = useState(service?.name ?? prefill?.name ?? "");
  const [healthUrl, setHealthUrl] = useState(service?.healthUrl ?? prefill?.healthUrl ?? "");
  const [expect, setExpect] = useState<ServiceExpect>(service?.expect ?? "2xx");
  const [timeoutMs, setTimeoutMs] = useState(service?.timeoutMs ?? 5000);
  const [source, setSource] = useState<"manual" | "discovered">(prefill?.source ?? "manual");
  const [tested, setTested] = useState(false);

  const urlValid = isValidUrl(healthUrl.trim());
  const canSave = name.trim().length > 0 && urlValid && !saving;

  const test = () => {
    setTested(true);
    onTest({ expect, healthUrl: healthUrl.trim(), timeoutMs });
  };

  const adopt = (item: DiscoveredService) => {
    setName(item.name);
    setHealthUrl(item.suggestedUrl);
    setSource("discovered");
    setTested(false);
  };

  return (
    <BottomSheet onClose={onClose} title={service ? "Backend bearbeiten" : "Backend hinzufügen"} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={styles.content}>
        <Field label="Name" maxLength={60} onChangeText={setName} placeholder="z. B. TT Tracker" value={name} />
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
          placeholder="http://127.0.0.1:3001/api/health"
          value={healthUrl}
        />

        <View style={styles.group}>
          <Text style={[styles.label, { color: colors.textSoft }]}>Gilt als online bei</Text>
          <View style={styles.options}>
            {EXPECT_OPTIONS.map((option) => (
              <OptionChip active={expect === option.id} key={option.id} label={option.label} onPress={() => setExpect(option.id)} />
            ))}
          </View>
        </View>

        <View style={styles.group}>
          <Text style={[styles.label, { color: colors.textSoft }]}>Timeout</Text>
          <View style={styles.options}>
            {TIMEOUT_OPTIONS.map((option) => (
              <OptionChip active={timeoutMs === option} key={option} label={`${option / 1000} s`} onPress={() => setTimeoutMs(option)} />
            ))}
          </View>
        </View>

        {tested && testing ? (
          <View style={[styles.result, { backgroundColor: colors.input }]}>
            <ActivityIndicator color={colors.accentText} />
            <Text style={[styles.resultTitle, { color: colors.textSoft }]}>Wird geprüft</Text>
          </View>
        ) : null}
        {tested && !testing && testResult ? (
          <View style={[styles.result, { backgroundColor: testResult.ok ? colors.successSoft : colors.dangerSoft }]}>
            {testResult.ok ? <Check color={colors.successText} size={18} /> : <AlertCircle color={colors.dangerText} size={18} />}
            <View style={styles.resultText}>
              <Text style={[styles.resultTitle, { color: testResult.ok ? colors.successText : colors.dangerText }]}>
                {testResult.ok
                  ? `${testResult.statusCode} OK in ${formatMs(testResult.latencyMs ?? 0)}`
                  : testResult.error ?? "Fehlgeschlagen"}
              </Text>
              {testResult.bodyPreview ? (
                <Text numberOfLines={2} style={[styles.preview, { color: colors.text }]}>
                  {testResult.bodyPreview}
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}
        {tested && !testing && testError ? (
          <View style={[styles.result, { backgroundColor: colors.dangerSoft }]}>
            <AlertCircle color={colors.dangerText} size={18} />
            <Text style={[styles.resultTitle, { color: colors.dangerText }]}>{testError.message}</Text>
          </View>
        ) : null}

        {!service && discovered.length ? (
          <View style={styles.group}>
            <SectionTitle>Auf dem Server gefunden</SectionTitle>
            <View style={[styles.found, { backgroundColor: colors.background }]}>
              {discovered.map((item, index) => (
                <View key={item.key} style={[styles.foundRow, index > 0 && { borderColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth }]}>
                  <View style={styles.foundText}>
                    <Text numberOfLines={1} style={[styles.foundTitle, { color: colors.text }]}>
                      {item.name}
                    </Text>
                    <Text numberOfLines={2} style={[styles.foundMeta, { color: item.healthPath ? colors.successText : colors.muted }]}>
                      {discoveredMeta(item)}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => adopt(item)}
                    style={({ pressed }) => [styles.foundButton, { backgroundColor: colors.accentSoft }, pressed && styles.pressed]}
                  >
                    <Text style={[styles.foundButtonLabel, { color: colors.accentText }]}>{item.healthPath ? "Übernehmen" : "Port nutzen"}</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.actions}>
          <Button disabled={!urlValid} loading={testing} onPress={test} style={styles.flex} variant="secondary">
            Testen
          </Button>
          <Button
            disabled={!canSave}
            loading={saving}
            onPress={() => onSave({ expect, healthUrl: healthUrl.trim(), name: name.trim(), source, timeoutMs })}
            style={styles.flex}
          >
            Speichern
          </Button>
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.xs
  },
  content: {
    gap: spacing.lg,
    paddingBottom: 32,
    paddingHorizontal: spacing.xl
  },
  flex: {
    flex: 1
  },
  found: {
    borderRadius: radius.md,
    paddingHorizontal: spacing.md
  },
  foundButton: {
    borderRadius: radius.full,
    height: 36,
    justifyContent: "center",
    paddingHorizontal: spacing.md
  },
  foundButtonLabel: {
    fontSize: 13,
    fontFamily: fonts.semibold
  },
  foundMeta: {
    fontSize: 12,
    fontFamily: fonts.medium
  },
  foundRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 60,
    paddingVertical: spacing.sm
  },
  foundText: {
    flex: 1,
    gap: 2,
    minWidth: 0
  },
  foundTitle: {
    fontSize: 14,
    fontFamily: fonts.semibold
  },
  group: {
    gap: spacing.sm
  },
  label: {
    fontSize: 13,
    fontFamily: fonts.semibold
  },
  option: {
    borderRadius: radius.full,
    height: 36,
    justifyContent: "center",
    paddingHorizontal: 14
  },
  optionLabel: {
    fontSize: 13,
    fontFamily: fonts.semibold
  },
  options: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  pressed: {
    opacity: 0.7
  },
  preview: {
    fontFamily: "monospace",
    fontSize: 12
  },
  result: {
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  resultText: {
    flex: 1,
    gap: 1,
    minWidth: 0
  },
  resultTitle: {
    ...typography.meta,
    fontSize: 14,
    fontFamily: fonts.semibold
  }
});
