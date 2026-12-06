import { StyleSheet, Text, View } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { MonitoredService } from "../../types";
import { formatClock, formatMs, formatPercent, reasonText, serviceStatus, SOURCE_LABEL } from "../../utils/server";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { AlertCircle } from "../ui/icons";
import { Button } from "../ui/Button";
import { StatusPill } from "../ui/StatusPill";
import { checkColor } from "./BackendList";
import { fonts } from "../../theme/fonts";

type BackendDetailSheetProps = {
  checking: boolean;
  onCheck: () => void;
  onClose: () => void;
  onEdit: () => void;
  onRemove: () => void;
  onTogglePause: () => void;
  saving: boolean;
  service: MonitoredService | null;
  visible: boolean;
};

const EXPECT_LABEL = { "200": "Nur 200", "2xx": "Jeder 2xx Status", json: "status: ok im JSON" } as const;

function outageText(service: MonitoredService) {
  const reason = reasonText(service);
  if (!reason || !service.failingSince) return null;

  const since = formatClock(service.failingSince);
  if (service.reason === "process_missing") {
    return {
      body: `Auf diesem Port hört seit ${since} kein Prozess mehr.${service.lastOkAt ? ` Zuletzt online: ${formatClock(service.lastOkAt)}.` : ""}`,
      title: reason
    };
  }

  return {
    body: `Fehlschläge seit ${since}.${service.lastCheck?.error ? ` Letzter Fehler: ${service.lastCheck.error}.` : ""}`,
    title: reason
  };
}

export function BackendDetailSheet({
  checking,
  onCheck,
  onClose,
  onEdit,
  onRemove,
  onTogglePause,
  saving,
  service,
  visible
}: BackendDetailSheetProps) {
  const colors = useThemeColors();
  if (!service) return null;

  const status = serviceStatus(service);
  const outage = outageText(service);
  const bars = service.recent;
  const maxLatency = Math.max(100, ...bars.map((check) => check.latencyMs ?? 0));

  const stats = [
    { label: "Uptime 24 h", value: service.uptime24h != null ? formatPercent(service.uptime24h, 1) : "Neu" },
    { label: "7 Tage", value: service.uptime7d != null ? formatPercent(service.uptime7d, 1) : "Neu" },
    { label: "Ø Antwort", value: service.avgLatency24h != null ? formatMs(service.avgLatency24h) : "k. A." }
  ];

  const info = [
    { label: "Health-URL", value: service.healthUrl },
    { label: "Gilt als online bei", value: EXPECT_LABEL[service.expect] },
    { label: "Quelle", value: SOURCE_LABEL[service.source] },
    { label: "Zuletzt geprüft", value: service.lastCheck ? formatClock(service.lastCheck.checkedAt) : "Noch nie" },
    { label: "Zuletzt online", value: service.lastOkAt ? formatClock(service.lastOkAt) : "Noch nie" }
  ];

  return (
    <BottomSheet onClose={onClose} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.overline, { color: colors.muted }]}>{`Backend · ${SOURCE_LABEL[service.source]}`}</Text>
          <View style={styles.titleRow}>
            <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
              {service.name}
            </Text>
            <StatusPill label={status.label} tone={status.tone} />
          </View>
        </View>

        {outage ? (
          <View style={[styles.alert, { backgroundColor: colors.dangerSoft }]}>
            <AlertCircle color={colors.dangerText} size={20} />
            <View style={styles.alertText}>
              <Text style={[styles.alertTitle, { color: colors.dangerText }]}>{outage.title}</Text>
              <Text style={[styles.alertBody, { color: colors.text }]}>{outage.body}</Text>
            </View>
          </View>
        ) : null}

        <View style={styles.stats}>
          {stats.map((stat) => (
            <View key={stat.label} style={[styles.stat, { backgroundColor: colors.input }]}>
              <Text style={[styles.statLabel, { color: colors.muted }]}>{stat.label}</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>{stat.value}</Text>
            </View>
          ))}
        </View>

        <View style={styles.block}>
          <View style={styles.blockHeader}>
            <Text style={[styles.overline, { color: colors.muted }]}>{`Antwortzeit · ${bars.length} Checks`}</Text>
            <View style={styles.legend}>
              <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
              <Text style={[styles.legendLabel, { color: colors.textSoft }]}>OK</Text>
              <View style={[styles.legendDot, { backgroundColor: colors.danger }]} />
              <Text style={[styles.legendLabel, { color: colors.textSoft }]}>Ausfall</Text>
            </View>
          </View>
          <View
            accessibilityLabel={`Antwortzeiten der letzten ${bars.length} Checks`}
            accessible
            style={[styles.bars, { backgroundColor: colors.background }]}
          >
            {bars.map((check) => (
              <View
                key={check.checkedAt}
                style={[
                  styles.bar,
                  {
                    backgroundColor: check.state === "fail" ? colors.danger : check.state === "slow" ? checkColor("slow", colors) : colors.primary,
                    height: check.state === "fail" ? "100%" : `${Math.max(12, ((check.latencyMs ?? 0) / maxLatency) * 100)}%`,
                    opacity: check.state === "fail" ? 1 : 0.8
                  }
                ]}
              />
            ))}
          </View>
        </View>

        <View style={[styles.info, { backgroundColor: colors.background }]}>
          {info.map((row, index) => (
            <View key={row.label} style={[styles.infoRow, index > 0 && { borderColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth }]}>
              <Text style={[styles.infoLabel, { color: colors.muted }]}>{row.label}</Text>
              <Text numberOfLines={1} style={[styles.infoValue, { color: colors.text }]}>
                {row.value}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.actions}>
          <Button loading={checking} onPress={onCheck}>
            Jetzt prüfen
          </Button>
          <View style={styles.actionRow}>
            <Button onPress={onEdit} style={styles.flex} variant="secondary">
              Bearbeiten
            </Button>
            <Button disabled={saving} onPress={onTogglePause} style={styles.flex} variant="secondary">
              {service.enabled ? "Pausieren" : "Fortsetzen"}
            </Button>
          </View>
          {service.source !== "self" ? (
            <Button disabled={saving} onPress={onRemove} variant="danger-soft">
              Entfernen
            </Button>
          ) : null}
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  actionRow: {
    flexDirection: "row",
    gap: spacing.sm
  },
  actions: {
    gap: spacing.sm
  },
  alert: {
    borderRadius: radius.md,
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: 14,
    paddingVertical: spacing.md
  },
  alertBody: {
    ...typography.meta
  },
  alertText: {
    flex: 1,
    gap: 2
  },
  alertTitle: {
    fontSize: 15,
    fontFamily: fonts.semibold
  },
  bar: {
    borderRadius: 2,
    flex: 1
  },
  bars: {
    alignItems: "flex-end",
    borderRadius: 14,
    flexDirection: "row",
    gap: 3,
    height: 84,
    padding: 10
  },
  block: {
    gap: spacing.sm
  },
  blockHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  content: {
    gap: spacing.lg,
    paddingBottom: 32,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm
  },
  flex: {
    flex: 1
  },
  header: {
    gap: spacing.xs
  },
  info: {
    borderRadius: radius.md,
    paddingHorizontal: 14
  },
  infoLabel: {
    ...typography.meta
  },
  infoRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    minHeight: 46
  },
  infoValue: {
    flexShrink: 1,
    fontSize: 13,
    fontFamily: fonts.semibold,
    textAlign: "right"
  },
  legend: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5
  },
  legendDot: {
    borderRadius: 2,
    height: 8,
    marginLeft: 7,
    width: 8
  },
  legendLabel: {
    fontSize: 12,
    fontFamily: fonts.semibold
  },
  overline: {
    ...typography.overline
  },
  stat: {
    borderRadius: 14,
    flex: 1,
    gap: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: 10
  },
  statLabel: {
    fontSize: 12,
    fontFamily: fonts.semibold
  },
  statValue: {
    ...typography.section
  },
  stats: {
    flexDirection: "row",
    gap: spacing.sm
  },
  title: {
    ...typography.title,
    flexShrink: 1
  },
  titleRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10
  }
});
