import { TransitStop } from "../../types";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { NameRow, StopSearchField } from "./StopSearchField";
import { ConnectionForm } from "./transitForms";

type ConnectionFormSheetProps = {
  destinationResults: TransitStop[];
  form: ConnectionForm;
  loading: boolean;
  onChange: (form: ConnectionForm) => void;
  onClose: () => void;
  onSubmit: () => void;
  originResults: TransitStop[];
  submitLabel: string;
  title: string;
  visible: boolean;
};

/** Create and edit sheet of a connection: name, symbol, start and destination stop. */
export function ConnectionFormSheet({ destinationResults, form, loading, onChange, onClose, onSubmit, originResults, submitLabel, title, visible }: ConnectionFormSheetProps) {
  const canSubmit = form.name.trim().length > 0 && Boolean(form.originStop) && Boolean(form.destinationStop);

  return (
    <BottomSheet onClose={onClose} title={title} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 18, paddingBottom: 24, paddingHorizontal: 20 }}>
        <NameRow icon={form.icon} name={form.name} namePlaceholder="z.B. Zur Schwabstraße" onChangeIcon={(icon) => onChange({ ...form, icon })} onChangeName={(name) => onChange({ ...form, name })} />
        <StopSearchField
          label="Von Haltestelle"
          onChange={(originQuery) => onChange({ ...form, originQuery, originStop: null })}
          onSelect={(originStop) => onChange({ ...form, originQuery: originStop.name, originStop })}
          placeholder="Universität"
          query={form.originStop?.name ?? form.originQuery}
          results={originResults}
          selected={form.originStop}
        />
        <StopSearchField
          label="Nach Haltestelle"
          onChange={(destinationQuery) => onChange({ ...form, destinationQuery, destinationStop: null })}
          onSelect={(destinationStop) => onChange({ ...form, destinationQuery: destinationStop.name, destinationStop })}
          placeholder="Schwabstraße"
          query={form.destinationStop?.name ?? form.destinationQuery}
          results={destinationResults}
          selected={form.destinationStop}
        />
        <Button block disabled={!canSubmit} loading={loading} onPress={onSubmit}>
          {submitLabel}
        </Button>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
