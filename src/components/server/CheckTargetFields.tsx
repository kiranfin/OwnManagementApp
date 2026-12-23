import { CheckKind } from "../../types";
import { isServiceKind, kindMeta } from "../../utils/checkKinds";
import { Field } from "../ui/Field";
import { digitsOnly } from "../ui/Input";
import { Segmented } from "../ui/Segmented";
import { TargetDraft } from "./backendForm";

type CheckTargetFieldsProps = {
  draft: TargetDraft;
  kind: CheckKind;
  /** Called when a field is left, the form tests the target then. */
  onBlur: () => void;
  onChange: (draft: TargetDraft) => void;
  /** Switches between systemd and Docker inside the "Dienst" type, null when the kind is fixed. */
  onKindChange: ((kind: CheckKind) => void) | null;
};

const SERVICE_OPTIONS = [
  { label: "systemd", value: "systemd" },
  { label: "Docker", value: "docker" }
] as const;

/** The address fields of a kind: a URL, host and port, or the name of a unit or container. */
export function CheckTargetFields({ draft, kind, onBlur, onChange, onKindChange }: CheckTargetFieldsProps) {
  const meta = kindMeta(kind);

  if (kind === "minecraft" || kind === "tcp") {
    return (
      <>
        <Field
          autoCapitalize="none"
          autoCorrect={false}
          label="Host"
          onBlur={onBlur}
          onChangeText={(host) => onChange({ ...draft, host })}
          placeholder="localhost"
          value={draft.host}
        />
        <Field
          inputMode="numeric"
          keyboardType="number-pad"
          label="Port"
          maxLength={5}
          onBlur={onBlur}
          format={digitsOnly}
          onChangeText={(port) => onChange({ ...draft, port })}
          placeholder={kind === "minecraft" ? "25565" : "5432"}
          value={draft.port}
        />
      </>
    );
  }

  return (
    <>
      {isServiceKind(kind) && onKindChange ? (
        <Segmented onChange={onKindChange} options={[...SERVICE_OPTIONS]} value={kind} />
      ) : null}
      <Field
        autoCapitalize="none"
        autoCorrect={false}
        inputMode={kind === "http" ? "url" : "text"}
        keyboardType={kind === "http" ? "url" : "default"}
        label={meta.targetLabel}
        onBlur={onBlur}
        onChangeText={(text) => onChange({ ...draft, text })}
        placeholder={meta.placeholder}
        value={draft.text}
      />
    </>
  );
}
