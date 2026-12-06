import { Pressable, StyleSheet, Text, View } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { AppColors } from "../../theme/colors";
import { radius, spacing, typography } from "../../theme/tokens";
import { DiscoveredService, MonitoredService } from "../../types";
import { formatPercent, serviceMeta, serviceStatus, SOURCE_LABEL } from "../../utils/server";
import { Search } from "../ui/icons";
import { StatusPill, statusToneColors } from "../ui/StatusPill";
import { SectionTitle } from "../ui/Typography";
import { fonts } from "../../theme/fonts";

const STRIP_LENGTH = 30;

export function checkColor(state: "ok" | "slow" | "fail", colors: AppColors) {
  if (state === "ok") return colors.success;
  if (state === "slow") return colors.warning;
  return colors.danger;
}

/** Last 30 checks, oldest left. Missing checks (new backend) stay grey. */
function CheckStrip({ service }: { service: MonitoredService }) {
  const colors = useThemeColors();
  const recent = service.recent.slice(-STRIP_LENGTH);
  const empty = Array.from({ length: STRIP_LENGTH - recent.length });

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.strip}>
      {empty.map((_, index) => (
        <View key={`empty-${index}`} style={[styles.stripBar, { backgroundColor: colors.input }]} />
      ))}
      {recent.map((check) => (
        <View key={check.checkedAt} style={[styles.stripBar, { backgroundColor: checkColor(check.state, colors) }]} />
      ))}
    </View>
  );
}

export function BackendList({ onOpen, services }: { onOpen: (service: MonitoredService) => void; services: MonitoredService[] }) {
  const colors = useThemeColors();

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <SectionTitle>Backends</SectionTitle>
        <Text style={[styles.sectionHint, { color: colors.muted }]}>Letzte 30 min · Uptime 24 h</Text>
      </View>
      <View style={[styles.list, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {services.map((service, index) => {
          const status = serviceStatus(service);
          const tone = statusToneColors(status.tone, colors);

          return (
            <Pressable
              accessibilityLabel={`${service.name}, ${status.label}`}
              accessibilityRole="button"
              key={service.id}
              onPress={() => onOpen(service)}
              style={({ pressed }) => [
                styles.row,
                index > 0 && { borderColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
                pressed && styles.pressed
              ]}
            >
              <View style={styles.rowTop}>
                <View style={[styles.dot, { backgroundColor: tone.fill }]} />
                <View style={styles.rowText}>
                  <View style={styles.nameLine}>
                    <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
                      {service.name}
                    </Text>
                    <Text style={[styles.source, { backgroundColor: colors.input, color: colors.textSoft }]}>{SOURCE_LABEL[service.source]}</Text>
                  </View>
                  <Text numberOfLines={1} style={[styles.meta, { color: service.status === "offline" ? colors.dangerText : colors.muted }]}>
                    {serviceMeta(service)}
                  </Text>
                </View>
                <View style={styles.rowEnd}>
                  <StatusPill label={status.label} tone={status.tone} />
                  <Text style={[styles.uptime, { color: colors.muted }]}>
                    {service.uptime24h != null ? formatPercent(service.uptime24h, service.uptime24h === 100 ? 0 : 1) : "Neu"}
                  </Text>
                </View>
              </View>
              <CheckStrip service={service} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

type DiscoveredListProps = {
  items: DiscoveredService[];
  onAdopt: (item: DiscoveredService) => void;
  onDismiss: (item: DiscoveredService) => void;
};

export function DiscoveredList({ items, onAdopt, onDismiss }: DiscoveredListProps) {
  const colors = useThemeColors();
  if (!items.length) return null;

  return (
    <View style={styles.section}>
      <SectionTitle>{`Neu erkannt · ${items.length}`}</SectionTitle>
      {items.map((item) => (
        <View key={item.key} style={[styles.found, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.foundTop}>
            <View style={[styles.foundIcon, { backgroundColor: colors.accentSoft }]}>
              <Search color={colors.accentText} size={18} />
            </View>
            <View style={styles.rowText}>
              <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
                {item.name}
              </Text>
              <Text numberOfLines={2} style={[styles.meta, { color: colors.muted }]}>
                {discoveredMeta(item)}
              </Text>
            </View>
          </View>
          <View style={styles.foundActions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => onAdopt(item)}
              style={({ pressed }) => [styles.foundButton, { backgroundColor: colors.accentSoft }, pressed && styles.pressed]}
            >
              <Text style={[styles.foundButtonLabel, { color: colors.accentText }]}>Übernehmen</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => onDismiss(item)}
              style={({ pressed }) => [styles.foundButton, { backgroundColor: colors.input }, pressed && styles.pressed]}
            >
              <Text style={[styles.foundButtonLabel, { color: colors.textSoft }]}>Ignorieren</Text>
            </Pressable>
          </View>
        </View>
      ))}
    </View>
  );
}

export function discoveredMeta(item: DiscoveredService) {
  const origin = item.via === "docker" ? `Docker · ${item.command ?? "Container"}` : item.command ?? "Prozess unbekannt";
  const health = item.healthPath ? `${item.healthPath} antwortet ${item.statusCode ?? 200}` : "Keine Health-Route gefunden";
  return `Port ${item.port} · ${origin} · ${health}`;
}

const styles = StyleSheet.create({
  dot: {
    borderRadius: radius.full,
    height: 10,
    width: 10
  },
  found: {
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.md,
    padding: 14
  },
  foundActions: {
    flexDirection: "row",
    gap: spacing.sm
  },
  foundButton: {
    alignItems: "center",
    borderRadius: radius.sm,
    flex: 1,
    height: 44,
    justifyContent: "center"
  },
  foundButtonLabel: {
    fontSize: 14,
    fontFamily: fonts.semibold
  },
  foundIcon: {
    alignItems: "center",
    borderRadius: radius.full,
    height: 40,
    justifyContent: "center",
    width: 40
  },
  foundTop: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md
  },
  list: {
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: 14
  },
  meta: {
    ...typography.meta
  },
  name: {
    ...typography.body,
    flexShrink: 1,
    fontFamily: fonts.semibold
  },
  nameLine: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm
  },
  pressed: {
    opacity: 0.7
  },
  row: {
    gap: 10,
    paddingVertical: 14
  },
  rowEnd: {
    alignItems: "flex-end",
    gap: spacing.xs
  },
  rowText: {
    flex: 1,
    gap: 2,
    minWidth: 0
  },
  rowTop: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md
  },
  section: {
    gap: spacing.sm
  },
  sectionHeader: {
    alignItems: "baseline",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  sectionHint: {
    fontSize: 12,
    fontFamily: fonts.medium,
    marginRight: 4
  },
  source: {
    borderRadius: radius.full,
    fontSize: 11,
    fontFamily: fonts.semibold,
    overflow: "hidden",
    paddingHorizontal: 7,
    paddingVertical: 2
  },
  strip: {
    flexDirection: "row",
    gap: 2,
    height: 16,
    paddingLeft: 22
  },
  stripBar: {
    borderRadius: 2,
    flex: 1
  },
  uptime: {
    fontSize: 12,
    fontFamily: fonts.medium
  }
});
