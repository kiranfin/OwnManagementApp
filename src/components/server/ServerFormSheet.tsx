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

/** "kiranfin-2" -> "K2", "Home Lab" -> "HL": the first letters of the words and the digits. */
export function suggestShort(name: string) {
  const parts = name.trim().split(/[\s\-_]+/).filter(Boolean);
  if (!parts.length) return "";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return parts.map((part) => part[0]).join("").slice(0, SHORT_LENGTH).toUpperCase();
}

function nullIfEmpty(value: string) {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

type ServerFormSheetProps = {
  onClose: () => void;
  onRemove?: () => void;
  onSave: (input: ServerInput) => void;
  saving: boolean;
  /** Set when editing an existing server. */
  server: ServerView | null;
  visible: boolean;
};

/** Add or edit a server: name, short name for the tile, color, provider, place and address. Mount with a new `key` per opening. */
export function ServerFormSheet({ onClose, onRemove, onSave, saving, server, visible }: ServerFormSheetProps) {
  const tokens = useTokens();
  const [name, setName] = useState(server?.name ?? "");
  const [short, setShort] = useState(server?.short ?? "");
  const [shortTouched, setShortTouched] = useState(Boolean(server));
  const [color, setColor] = useState<ServerColor>(server?.color ?? "blue");
  const [provider, setProvider] = useState(server?.provider ?? "");
  const [location, setLocation] = useState(server?.location ?? "");
  const [address, setAddress] = useState(server?.address ?? "");

  const canSave = name.trim().length > 0 && short.trim().length > 0 && !saving;

  return (
    <BottomSheet onClose={onClose} title={server ? "Server bearbeiten" : "Server hinzufügen"} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 16, paddingBottom: 32, paddingHorizontal: 20 }}>
        <Field
          label="Name"
          maxLength={40}
          onChangeText={(value) => {
            setName(value);
            if (!shortTouched) setShort(suggestShort(value));
          }}
          placeholder="z. B. kiranfin-2"
          value={name}
        />
        <Field
          autoCapitalize="characters"
          helper="Bis zu drei Zeichen für die Kachel"
          label="Kürzel"
          maxLength={SHORT_LENGTH}
          onChangeText={(value) => {
            setShortTouched(true);
            setShort(value.toUpperCase());
          }}
          value={short}
        />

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

        <Field label="Anbieter" maxLength={60} onChangeText={setProvider} placeholder="optional, z. B. Hetzner" value={provider} />
        <Field label="Ort" maxLength={60} onChangeText={setLocation} placeholder="optional, z. B. Nürnberg" value={location} />
        <Field
          autoCapitalize="none"
          autoCorrect={false}
          label="Adresse"
          maxLength={120}
          onChangeText={setAddress}
          placeholder="optional, IP oder Domain"
          value={address}
        />

        <View className="mt-1 gap-2">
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
            {server ? "Speichern" : "Weiter zum Agent"}
          </Button>
          {server && onRemove ? (
            <Button disabled={saving} onPress={onRemove} variant="danger-soft">
              Server entfernen
            </Button>
          ) : null}
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
