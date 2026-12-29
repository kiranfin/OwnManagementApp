import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { MonitoredService } from "../../types";
import { Plus } from "../ui/icons";
import { Text } from "../ui/Text";
import { SectionTitle } from "../ui/Typography";
import { BackendRow } from "./BackendRow";

type ServerBackendsProps = { onAdd: () => void; onOpen: (service: MonitoredService) => void; services: MonitoredService[] };

/** The backends of one server on its page, with the row that adds another one. */
export function ServerBackends({ onAdd, onOpen, services }: ServerBackendsProps) {
  const tokens = useTokens();

  return (
    <View className="gap-2.5">
      <SectionTitle>Backends</SectionTitle>
      <View className="overflow-hidden rounded-md border border-line bg-surface">
        {services.map((service, index) => (
          <BackendRow first={index === 0} key={service.id} onOpen={onOpen} service={service} />
        ))}
        <Pressable
          accessibilityRole="button"
          className={`min-h-14 flex-row items-center gap-3 px-3.5 py-2.5 active:opacity-70 ${services.length ? "border-t border-line" : ""}`}
          onPress={onAdd}
        >
          <Plus color={tokens.accentText} size={18} />
          <Text tone="accent" variant="labelS">
            Backend hinzufügen
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
