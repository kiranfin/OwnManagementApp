import { useState } from "react";
import { View } from "react-native";
import { CreateGiftInput } from "../../api/birthdays.api";
import { GiftIdea } from "../../types";
import { parsePriceToCents } from "../../utils/gifts";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";

/** What the form hands back: empty fields are null so an edit can clear them. */
export type GiftIdeaValues = { note: string | null; priceCents: number | null; title: string; url: string | null };

type GiftIdeaFormProps = {
  /** Hairline above an inset form that is not the first row. */
  divider?: boolean;
  /** The idea to edit, or undefined for a new one. */
  gift?: GiftIdea;
  /** Drawn inside the list of ideas (no own card edge). */
  inset?: boolean;
  onCancel: () => void;
  /** Only shown when editing. */
  onDelete?: () => void;
  onSubmit: (values: GiftIdeaValues) => void;
  saving?: boolean;
};

/** Leaves out empty fields, the create body takes no nulls. */
export function toCreateGift(values: GiftIdeaValues): CreateGiftInput {
  return {
    title: values.title,
    ...(values.note ? { note: values.note } : {}),
    ...(values.url ? { url: values.url } : {}),
    ...(values.priceCents !== null ? { priceCents: values.priceCents } : {})
  };
}

function priceText(gift?: GiftIdea) {
  return gift?.priceCents != null ? (gift.priceCents / 100).toFixed(2).replace(".", ",") : "";
}

/** Inline form of a gift idea: title, note, link and price. Used to add one and to edit one in place. */
export function GiftIdeaForm({ divider, gift, inset, onCancel, onDelete, onSubmit, saving }: GiftIdeaFormProps) {
  const [title, setTitle] = useState(gift?.title ?? "");
  const [note, setNote] = useState(gift?.note ?? "");
  const [url, setUrl] = useState(gift?.url ?? "");
  const [price, setPrice] = useState(priceText(gift));

  const priceCents = parsePriceToCents(price);
  const priceError = priceCents === undefined ? "Zum Beispiel 29,90" : undefined;
  const canSave = Boolean(title.trim()) && priceCents !== undefined && !saving;

  const submit = () => {
    if (!canSave || priceCents === undefined) return;
    onSubmit({ note: note.trim() || null, priceCents, title: title.trim(), url: url.trim() || null });
  };

  return (
    <View className={`gap-3 bg-surface p-3 ${inset ? (divider ? "border-t border-line" : "") : "rounded-md border border-line"}`}>
      <Field autoFocus label="Idee" maxLength={200} onChangeText={setTitle} placeholder="z. B. Kochbuch" returnKeyType="next" value={title} />
      <Field label="Notiz" maxLength={500} onChangeText={setNote} placeholder="Optional" value={note} />
      <View className="flex-row items-start gap-3">
        <View className="flex-1">
          <Field autoCapitalize="none" autoCorrect={false} inputMode="url" label="Link" onChangeText={setUrl} placeholder="Optional" value={url} />
        </View>
        <View className="w-28">
          <Field error={priceError} inputMode="decimal" label="Preis in €" onChangeText={setPrice} placeholder="Optional" value={price} />
        </View>
      </View>
      <View className="flex-row items-center gap-2">
        {onDelete ? (
          <Button onPress={onDelete} size="sm" variant="danger-text">
            Löschen
          </Button>
        ) : null}
        <View className="flex-1" />
        <Button onPress={onCancel} size="sm" variant="ghost">
          Abbrechen
        </Button>
        <Button disabled={!canSave} loading={saving} onPress={submit} size="sm">
          {gift ? "Speichern" : "Hinzufügen"}
        </Button>
      </View>
    </View>
  );
}
