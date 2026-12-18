import { useState } from "react";
import { Pressable, View } from "react-native";
import { ServerInput } from "../../api/server.api";
import { useTokens } from "../../theme/useTokens";
import { SERVER_COLORS, ServerColor, ServerView } from "../../types";
import { serverTagClasses } from "../../utils/server";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { Check } from "../ui/icons";
import { Text } from "../ui/Text";
import { ServerTag } from "./ServerRows";

const COLOR_LABEL: Record<ServerColor, string> = {
  amber: "Bernstein",
  blue: "Blau",
  green: "Grün",
  plum: "Pflaume",
  red: "Rot",
  stone: "Stein",
  teal: "Petrol"
};

const SHORT_LENGTH = 3;

function nullIfEmpty(value: string) {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

type ServerFormSheetProps = {
  onClose: () => void;
  onRemove: () => void;
  onSave: (input: ServerInput) => void;
  saving: boolean;
  server: ServerView;
  visible: boolean;
};

/** Edit a server: name, short name for the tile, color, provider, place and address. Servers are added with a command, see `ConnectSheet`. Mount with a new `key` per opening. */
export function ServerFormSheet({ onClose, onRemove, onSave, saving, server, visible }: ServerFormSheetProps) {
  const tokens = useTokens();
  const [name, setName] = useState(server.name);
  const [short, setShort] = useState(server.short);
  const [color, setColor] = useState<ServerColor>(server.color);
  const [provider, setProvider] = useState(server.provider ?? "");
  const [location, setLocation] = useState(server.location ?? "");
  const [address, setAddress] = useState(server.address ?? "");

  const canSave = name.trim().length > 0 && short.trim().length > 0 && !saving;

  return (
    <BottomSheet onClose={onClose} title="Server bearbeiten" visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 16, paddingBottom: 32, paddingHorizontal: 20 }}>
        <View className="flex-row items-center gap-3">
          <ServerTag server={{ color, short: short || "?" }} size={48} />
          <Text className="flex-1" numberOfLines={1} variant="h5">
            {name.trim() || "Server"}
          </Text>
        </View>

        <View className="flex-row gap-3">
          <View className="flex-[2]">
            <Field label="Name" maxLength={40} onChangeText={setName} placeholder="z. B. kiranfin-2" value={name} />
          </View>
          <View className="flex-1">
            <Field autoCapitalize="characters" label="Kürzel" maxLength={SHORT_LENGTH} onChangeText={(value) => setShort(value.toUpperCase())} value={short} />
          </View>
        </View>

        <View className="gap-2">
          <Text tone="soft" variant="labelS">
            Farbe
          </Text>
          <View className="flex-row flex-wrap gap-2.5">
            {SERVER_COLORS.map((option) => {
              const classes = serverTagClasses(option);
              const selected = option === color;
              return (
                <Pressable
                  accessibilityLabel={COLOR_LABEL[option]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  className={`size-11 items-center justify-center rounded-sm active:opacity-70 ${classes.box} ${selected ? "border-2 border-ink" : ""}`}
                  key={option}
                  onPress={() => setColor(option)}
                >
                  {selected ? <Check color={tokens.ink} size={18} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="flex-row gap-3">
          <View className="flex-1">
            <Field label="Anbieter" maxLength={60} onChangeText={setProvider} placeholder="z. B. Hetzner" value={provider} />
          </View>
          <View className="flex-1">
            <Field label="Ort" maxLength={60} onChangeText={setLocation} placeholder="z. B. Nürnberg" value={location} />
          </View>
        </View>
        <Field
          autoCapitalize="none"
          autoCorrect={false}
          label="Adresse"
          maxLength={120}
          onChangeText={setAddress}
          placeholder="optional, IP oder Domain"
          value={address}
        />

        <Button
          disabled={!canSave}
          loading={saving}
          onPress={() =>
            onSave({
              address: nullIfEmpty(address),
              color,
              location: nullIfEmpty(location),
              name: name.trim(),
              provider: nullIfEmpty(provider),
              short: short.trim()
            })
          }
        >
          Speichern
        </Button>

        <View className="items-center gap-1 pt-2">
          <Button disabled={saving} onPress={onRemove} variant="danger-text">
            Server entfernen
          </Button>
          <Text className="text-center" tone="muted" variant="caption">
            Die Backends dieses Servers und ihr Verlauf werden mit gelöscht. Den Agent auf dem Server stoppst du selbst.
          </Text>
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
