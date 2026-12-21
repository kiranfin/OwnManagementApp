import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { TransitStop } from "../../types";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { LocateFixed } from "../ui/icons";
import { Text } from "../ui/Text";
import { isValidWalkInput } from "../../utils/leaveTime";
import { NameRow, StopSearchField } from "./StopSearchField";
import { PlaceForm } from "./transitForms";

type PlaceFormSheetProps = {
  /** Whether the own position is already known (changes the hint). */
  hasCoords: boolean;
  form: PlaceForm;
  hintText?: string;
  loading: boolean;
  onChange: (form: PlaceForm) => void;
  onClose: () => void;
  onSubmit: () => void;
  results: TransitStop[];
  submitLabel: string;
  title: string;
  visible: boolean;
};

function defaultHint(form: PlaceForm, hasCoords: boolean) {
  if (form.centerStop) return "Die ausgewählte Haltestelle wird als Mittelpunkt gespeichert.";
  return hasCoords ? "Ohne Haltestelle wird dein aktueller Standort gespeichert." : "Ohne Haltestelle wird beim Speichern dein Standort abgefragt.";
}

/** Create and edit sheet of a place: name, symbol, radius and the center (a stop or the own position). */
export function PlaceFormSheet({ form, hasCoords, hintText, loading, onChange, onClose, onSubmit, results, submitLabel, title, visible }: PlaceFormSheetProps) {
  const tokens = useTokens();
  const walkValid = isValidWalkInput(form.walkMinutes);
  const canSubmit = form.name.trim().length > 0 && Number(form.radiusKm) > 0 && walkValid;

  return (
    <BottomSheet onClose={onClose} title={title} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 18, paddingBottom: 24, paddingHorizontal: 20 }}>
        <NameRow icon={form.icon} name={form.name} namePlaceholder="z.B. Universität Stuttgart" onChangeIcon={(icon) => onChange({ ...form, icon })} onChangeName={(name) => onChange({ ...form, name })} />
        <Field keyboardType="decimal-pad" format={(value) => value.replace(",", ".")} label="Radius in km" onChangeText={(radiusKm) => onChange({ ...form, radiusKm })} placeholder="1.5" value={form.radiusKm} />
        <Field
          error={walkValid ? undefined : "Bitte eine ganze Zahl von 0 bis 120 eingeben."}
          helper="Damit siehst du bei jeder Verbindung, wann du losgehen musst. Leer lassen, wenn nichts angezeigt werden soll."
          keyboardType="number-pad"
          label="Weg zur Haltestelle in Min"
          onChangeText={(walkMinutes) => onChange({ ...form, walkMinutes })}
          placeholder="8"
          value={form.walkMinutes}
        />
        <StopSearchField
          label="Mittelpunkt"
          onChange={(centerQuery) => onChange({ ...form, centerQuery, centerStop: null })}
          onSelect={(centerStop) => onChange({ ...form, centerQuery: centerStop.name, centerStop, name: form.name.trim().length ? form.name : centerStop.shortName })}
          placeholder="Haltestelle suchen"
          query={form.centerStop?.name ?? form.centerQuery}
          results={results}
          selected={form.centerStop}
        />
        <View className="flex-row items-center gap-3 rounded-sm bg-surface-sunken p-3">
          <LocateFixed color={tokens.accentText} size={18} />
          <Text className="flex-1" tone="muted" variant="bodyS">
            {hintText ?? defaultHint(form, hasCoords)}
          </Text>
        </View>
        <Button block disabled={!canSubmit} loading={loading} onPress={onSubmit}>
          {submitLabel}
        </Button>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
