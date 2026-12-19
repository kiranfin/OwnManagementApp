import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { useTokens } from "../../theme/useTokens";
import { ShoppingList } from "../../types";
import { marketColor, marketColors, nextMarketColor, sectionCountLabel } from "../../utils/shopping";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { ArrowDown, ArrowUp, Pencil } from "../ui/icons";
import { SharedSwitch } from "../household/SharedSwitch";
import { Text } from "../ui/Text";

type ShoppingMarketsSheetProps = {
  /** Market that opens straight in edit mode (pencil in its section header). */
  editListId?: string | null;
  lists: ShoppingList[];
  onClose: () => void;
  onCreate: (name: string, color: string, shared: boolean) => void;
  onRemove: (list: ShoppingList) => void;
  onReorder: (ids: string[]) => void;
  onUpdate: (list: ShoppingList, patch: { color: string; name: string; shared?: boolean }) => void;
  /** Shows the "Geteilt" switch. True while the user is in a household. */
  showShared: boolean;
  visible: boolean;
};

/** Order, rename, recolor, delete and add markets. The order is the order of the sections. */
export function ShoppingMarketsSheet({ editListId, lists, onClose, onCreate, onRemove, onReorder, onUpdate, showShared, visible }: ShoppingMarketsSheetProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState<string>(marketColors[0]);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState<string>(marketColors[0]);
  const [editShared, setEditShared] = useState(false);
  const [newShared, setNewShared] = useState(true);

  useEffect(() => {
    if (!visible) return;
    const index = lists.findIndex((list) => list.id === editListId);
    if (index >= 0) startEdit(lists[index], index);
    else setEditingId(null);
    setNewName("");
    setNewColor(nextMarketColor(lists));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the sheet opens (or shows another entry), not on every refetch
  }, [visible]);

  const move = (index: number, direction: -1 | 1) => {
    const ids = lists.map((list) => list.id);
    const target = index + direction;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    onReorder(ids);
  };

  const startEdit = (list: ShoppingList, index: number) => {
    setEditingId(list.id);
    setEditName(list.name);
    setEditColor(marketColor(list, index));
    setEditShared(list.shared);
  };

  const saveEdit = (list: ShoppingList) => {
    const name = editName.trim();
    if (!name) {
      showAlert("Name fehlt", "Bitte gib einen Namen ein.", undefined, { tone: "info" });
      return;
    }
    // The backend lets just the creator make a shared market private, so only a change is sent.
    onUpdate(list, showShared && editShared !== list.shared ? { color: editColor, name, shared: editShared } : { color: editColor, name });
    setEditingId(null);
  };

  const confirmRemove = (list: ShoppingList) => {
    const count = list.items.length;
    showAlert(
      `${list.name} löschen?`,
      count ? `Der Markt und seine ${count} Einträge werden gelöscht.` : "Der Markt wird gelöscht.",
      [
        { style: "cancel", text: "Abbrechen" },
        {
          onPress: () => {
            setEditingId(null);
            onRemove(list);
          },
          style: "destructive",
          text: "Löschen"
        }
      ]
    );
  };

  const create = () => {
    const name = newName.trim();
    if (!name) return;
    onCreate(name, newColor, newShared);
    setNewName("");
    setNewColor(nextMarketColor([...lists, { color: newColor } as ShoppingList]));
  };

  return (
    <BottomSheet onClose={onClose} title="Märkte" visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 18, paddingBottom: 28, paddingHorizontal: 20 }}>
        <Text tone="muted" variant="bodyS">
          Sortiere die Märkte so, wie du durch die Läden gehst.
        </Text>

        {lists.length ? (
          <View className="overflow-hidden rounded-md border border-line">
            {lists.map((list, index) => {
              const color = marketColor(list, index);
              const editing = editingId === list.id;
              const toggleEdit = () => (editing ? setEditingId(null) : startEdit(list, index));

              return (
                <View className={index > 0 ? "border-t border-line" : ""} key={list.id}>
                  <View className="min-h-[60px] flex-row items-center gap-1.5 pl-3.5 pr-1">
                    <View className="size-3 rounded-xs" style={{ backgroundColor: editing ? editColor : color }} />
                    <Pressable accessibilityLabel={`${list.name} bearbeiten`} accessibilityRole="button" className="ml-1.5 min-w-0 flex-1 gap-0.5 py-2 active:opacity-70" onPress={toggleEdit}>
                      <Text numberOfLines={1} variant="h6">
                        {list.name}
                      </Text>
                      <Text numberOfLines={1} tone="muted" variant="bodyS">
                        {sectionCountLabel(list)}
                      </Text>
                    </Pressable>
                    <SmallButton disabled={index === 0} icon="up" label={`${list.name} nach oben`} onPress={() => move(index, -1)} />
                    <SmallButton disabled={index === lists.length - 1} icon="down" label={`${list.name} nach unten`} onPress={() => move(index, 1)} />
                    <SmallButton icon="edit" label={`${list.name} bearbeiten`} onPress={toggleEdit} />
                  </View>

                  {editing ? (
                    <View className="gap-3.5 px-3 pb-3.5">
                      <Field label="Name" maxLength={120} onChangeText={setEditName} returnKeyType="done" value={editName} />
                      <Swatches onPick={setEditColor} value={editColor} />
                      {showShared ? <SharedSwitch onChange={setEditShared} subject="diesen Markt" value={editShared} /> : null}
                      <View className="flex-row gap-2">
                        <Button onPress={() => confirmRemove(list)} style={{ flex: 1 }} variant="danger-soft">
                          Löschen
                        </Button>
                        <Button onPress={() => saveEdit(list)} style={{ flex: 2 }}>
                          Speichern
                        </Button>
                      </View>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : null}

        <View className="gap-3">
          <Field
            label="Neuer Markt"
            maxLength={120}
            onChangeText={setNewName}
            onSubmitEditing={create}
            placeholder="z. B. Edeka, Wochenmarkt"
            returnKeyType="done"
            value={newName}
          />
          <Swatches onPick={setNewColor} value={newColor} />
          {showShared ? <SharedSwitch onChange={setNewShared} subject="diesen Markt" value={newShared} /> : null}
          <Button disabled={!newName.trim()} onPress={create} variant="secondary">
            Markt hinzufügen
          </Button>
        </View>

        <Text tone="muted" variant="bodyS">
          Beim Löschen eines Marktes gehen seine Einträge mit.
        </Text>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

function SmallButton({ disabled, icon, label, onPress }: { disabled?: boolean; icon: "down" | "edit" | "up"; label: string; onPress: () => void }) {
  const tokens = useTokens();
  const Icon = icon === "up" ? ArrowUp : icon === "down" ? ArrowDown : Pencil;

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      className={`h-11 w-9 items-center justify-center active:opacity-70 ${disabled ? "opacity-30" : ""}`}
      disabled={disabled}
      hitSlop={2}
      onPress={onPress}
    >
      <Icon color={tokens.inkSoft} size={17} />
    </Pressable>
  );
}

function Swatches({ onPick, value }: { onPick: (color: string) => void; value: string }) {
  return (
    <View accessibilityRole="radiogroup" className="flex-row justify-between">
      {marketColors.map((color) => {
        const selected = color === value;
        return (
          <Pressable
            accessibilityLabel={`Farbe ${color}`}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            className="size-[38px] rounded-full border-2 p-[3px]"
            key={color}
            onPress={() => onPick(color)}
            style={{ borderColor: selected ? color : "transparent" }}
          >
            <View className="flex-1 rounded-full" style={{ backgroundColor: color }} />
          </Pressable>
        );
      })}
    </View>
  );
}
