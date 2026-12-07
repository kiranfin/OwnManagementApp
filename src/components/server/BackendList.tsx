import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import type { Tokens } from "../../theme/palette";
import { DiscoveredService, MonitoredService } from "../../types";
import { formatPercent, serviceMeta, serviceStatus, SOURCE_LABEL } from "../../utils/server";
import { Button } from "../ui/Button";
import { IconTile } from "../ui/ListGroup";
import { Search } from "../ui/icons";
import { StatusPill, statusToneColors } from "../ui/StatusPill";
import { Tag } from "../ui/Tag";
import { Text } from "../ui/Text";
import { SectionTitle } from "../ui/Typography";

const STRIP_LENGTH = 30;

export function checkColor(state: "ok" | "slow" | "fail", tokens: Tokens) {
  if (state === "ok") return tokens.success;
  if (state === "slow") return tokens.warning;
  return tokens.danger;
}

/** Last 30 checks, oldest left. Missing checks (new backend) stay grey. */
function CheckStrip({ service }: { service: MonitoredService }) {
  const tokens = useTokens();
  const recent = service.recent.slice(-STRIP_LENGTH);
  const empty = Array.from({ length: STRIP_LENGTH - recent.length });

  return (
    <View accessibilityElementsHidden className="h-4 flex-row gap-0.5 pl-[22px]" importantForAccessibility="no-hide-descendants">
      {empty.map((_, index) => (
        <View className="flex-1 rounded-[2px] bg-surface-sunken" key={`empty-${index}`} />
      ))}
      {recent.map((check) => (
        <View className="flex-1 rounded-[2px]" key={check.checkedAt} style={{ backgroundColor: checkColor(check.state, tokens) }} />
      ))}
    </View>
  );
}

export function BackendList({ onOpen, services }: { onOpen: (service: MonitoredService) => void; services: MonitoredService[] }) {
  const tokens = useTokens();

  return (
    <View className="gap-2">
      <View className="flex-row items-baseline justify-between">
        <SectionTitle>Backends</SectionTitle>
        <Text className="mr-1" tone="muted" variant="caption">
          Letzte 30 Minuten, Uptime 24 h
        </Text>
      </View>
      <View className="overflow-hidden rounded-md border border-line bg-surface px-3.5">
        {services.map((service, index) => {
          const status = serviceStatus(service);
          const tone = statusToneColors(status.tone, tokens);

          return (
            <Pressable
              accessibilityLabel={`${service.name}, ${status.label}`}
              accessibilityRole="button"
              className={`gap-2.5 py-3.5 active:opacity-70 ${index > 0 ? "border-t border-line" : ""}`}
              key={service.id}
              onPress={() => onOpen(service)}
            >
              <View className="flex-row items-center gap-3">
                <View className="size-2.5 rounded-full" style={{ backgroundColor: tone.fill }} />
                <View className="min-w-0 flex-1 gap-0.5">
                  <View className="flex-row items-center gap-2">
                    <Text className="shrink" numberOfLines={1} variant="h6">
                      {service.name}
                    </Text>
                    <Tag label={SOURCE_LABEL[service.source]} />
                  </View>
                  <Text numberOfLines={1} tone={service.status === "offline" ? "danger" : "muted"} variant="bodyS">
                    {serviceMeta(service)}
                  </Text>
                </View>
                <View className="items-end gap-1">
                  <StatusPill label={status.label} tone={status.tone} />
                  <Text tabular tone="muted" variant="caption">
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
  if (!items.length) return null;

  return (
    <View className="gap-2">
      <SectionTitle>{`Neu erkannt, ${items.length}`}</SectionTitle>
      {items.map((item) => (
        <View className="gap-3 rounded-md border border-line bg-surface p-3.5" key={item.key}>
          <View className="flex-row items-center gap-3">
            <IconTile icon={Search} round size={40} tone="accent" />
            <View className="min-w-0 flex-1 gap-0.5">
              <Text numberOfLines={1} variant="h6">
                {item.name}
              </Text>
              <Text numberOfLines={2} tone="muted" variant="bodyS">
                {discoveredMeta(item)}
              </Text>
            </View>
          </View>
          <View className="flex-row gap-2">
            <Button onPress={() => onAdopt(item)} style={{ flex: 1 }} variant="secondary">
              Übernehmen
            </Button>
            <Button onPress={() => onDismiss(item)} style={{ flex: 1 }} variant="outline">
              Ignorieren
            </Button>
          </View>
        </View>
      ))}
    </View>
  );
}

export function discoveredMeta(item: DiscoveredService) {
  const origin = item.via === "docker" ? `Docker, ${item.command ?? "Container"}` : item.command ?? "Prozess unbekannt";
  const health = item.healthPath ? `${item.healthPath} antwortet ${item.statusCode ?? 200}` : "Keine Health-Route gefunden";
  return `Port ${item.port}, ${origin}, ${health}`;
}
