import { useState } from "react";
import { Linking, Pressable, View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { useGiftActions } from "../../hooks/useGiftActions";
import { Birthday, GiftIdea } from "../../types";
import { formatGiftPrice, giftsOf, sortGifts } from "../../utils/gifts";
import { Button } from "../ui/Button";
import { Checkbox } from "../ui/Checkbox";
import { IconButton } from "../ui/IconButton";
import { ExternalLink, Plus } from "../ui/icons";
import { Text } from "../ui/Text";
import { GiftIdeaForm, GiftIdeaValues, toCreateGift } from "./GiftIdeaForm";

/** The backend keeps at most this many ideas per person. */
const MAX_GIFT_IDEAS = 50;

/** "add" for the add form, the id of the idea that is being edited, or null. */
type Editing = "add" | string | null;

/** Opens the link of an idea. Links typed without a scheme get https. */
async function openGiftLink(url: string) {
  const target = /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`;
  try {
    await Linking.openURL(target);
  } catch (error) {
    console.warn("Gift link could not be opened", error);
    showAlert("Link lässt sich nicht öffnen", target);
  }
}

/**
 * "Geschenkideen" of a saved person: open ideas first, bought ones struck through below. Tick marks an idea as bought,
 * a tap on the text edits it in place, "Gekaufte entfernen" clears the bought ones.
 */
export function GiftIdeasSection({ birthday }: { birthday: Birthday }) {
  const actions = useGiftActions(birthday.id);
  const [editing, setEditing] = useState<Editing>(null);
  const [adding, setAdding] = useState(false);
  const gifts = sortGifts(giftsOf(birthday));
  const bought = gifts.filter((gift) => gift.done).length;
  const full = gifts.length >= MAX_GIFT_IDEAS;

  const add = async (values: GiftIdeaValues) => {
    setAdding(true);
    const saved = await actions.add(toCreateGift(values));
    setAdding(false);
    if (saved) setEditing(null);
  };

  const confirmRemove = (gift: GiftIdea) =>
    showAlert("Idee löschen?", `„${gift.title}“ wird gelöscht.`, [
      { style: "cancel", text: "Abbrechen" },
      {
        onPress: () => {
          setEditing(null);
          void actions.remove(gift);
        },
        style: "destructive",
        text: "Löschen"
      }
    ]);

  return (
    <View className="gap-2.5">
      <View className="min-h-6 flex-row items-center gap-2">
        <Text tone="soft" variant="labelS">
          Geschenkideen
        </Text>
        <View className="flex-1" />
        {bought ? (
          <Pressable accessibilityRole="button" className="min-h-11 justify-center px-1 active:opacity-70" hitSlop={4} onPress={() => void actions.clearDone()}>
            <Text tone="accent" variant="labelS">
              Gekaufte entfernen
            </Text>
          </Pressable>
        ) : null}
      </View>

      {gifts.length ? (
        <View className="overflow-hidden rounded-md border border-line bg-surface">
          {gifts.map((gift, index) =>
            editing === gift.id ? (
              <GiftIdeaForm
                divider={index > 0}
                gift={gift}
                inset
                key={gift.id}
                onCancel={() => setEditing(null)}
                onDelete={() => confirmRemove(gift)}
                onSubmit={(values) => {
                  setEditing(null);
                  void actions.update(gift, values);
                }}
              />
            ) : (
              <GiftRow first={index === 0} gift={gift} key={gift.id} onEdit={() => setEditing(gift.id)} onToggle={() => void actions.toggleDone(gift)} />
            )
          )}
        </View>
      ) : editing !== "add" ? (
        <Text tone="muted" variant="bodyS">
          Noch keine Ideen. Notier dir hier, was gut passen würde.
        </Text>
      ) : null}

      {editing === "add" ? (
        <GiftIdeaForm onCancel={() => setEditing(null)} onSubmit={add} saving={adding} />
      ) : full ? (
        <Text tone="muted" variant="bodyS">
          {`Höchstens ${MAX_GIFT_IDEAS} Ideen pro Person`}
        </Text>
      ) : (
        <Button block icon={Plus} onPress={() => setEditing("add")} variant="outline">
          Idee hinzufügen
        </Button>
      )}
    </View>
  );
}

function GiftRow({ first, gift, onEdit, onToggle }: { first: boolean; gift: GiftIdea; onEdit: () => void; onToggle: () => void }) {
  const meta = [gift.note, formatGiftPrice(gift.priceCents)].filter(Boolean).join(" · ");

  return (
    <View className={`min-h-14 flex-row items-center pr-1 ${first ? "" : "border-t border-line"}`}>
      <Checkbox accessibilityLabel={`${gift.title} gekauft`} checked={gift.done} onChange={onToggle} />
      <Pressable accessibilityHint="Bearbeiten" accessibilityRole="button" className={`min-w-0 flex-1 gap-0.5 py-2.5 active:opacity-70 ${gift.url ? "" : "pr-3"}`} onPress={onEdit}>
        <Text className={gift.done ? "line-through" : ""} numberOfLines={2} tone={gift.done ? "muted" : "ink"} variant="body">
          {gift.title}
        </Text>
        {meta ? (
          <Text numberOfLines={1} tone="muted" variant="bodyS">
            {meta}
          </Text>
        ) : null}
      </Pressable>
      {gift.url ? (
        <IconButton accessibilityLabel={`Link zu ${gift.title} öffnen`} icon={ExternalLink} onPress={() => gift.url && void openGiftLink(gift.url)} size={18} tone="plain" />
      ) : null}
    </View>
  );
}
