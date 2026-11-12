import { useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { ShoppingClearSheet } from "../../components/shopping/ShoppingClearSheet";
import { ShoppingItemSheet } from "../../components/shopping/ShoppingItemSheet";
import { ShoppingMarketsSheet } from "../../components/shopping/ShoppingMarketsSheet";
import { ShoppingSection } from "../../components/shopping/ShoppingSection";
import { UndoToast } from "../../components/shopping/UndoToast";
import { ArrowUpDown, Plus } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StateView } from "../../components/ui/StateView";
import { useShoppingActions, useShoppingLists } from "../../hooks/useShopping";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { ShoppingItem, ShoppingList } from "../../types";
import { marketColor, nextMarketColor, parseEntry } from "../../utils/shopping";

type Undo = { id: number; items: ShoppingItem[]; listId: string; text: string };

function summary(lists: ShoppingList[]) {
  if (!lists.length) return "Noch keine Märkte";
  const open = lists.reduce((sum, list) => sum + list.items.filter((item) => !item.checked).length, 0);
  return `${open} offen in ${lists.length} ${lists.length === 1 ? "Markt" : "Märkten"}`;
}

/** Einkauf: one page, every market is its own section with its own items, like a Notion todo list. */
export function ShoppingScreen({ navigation }: { navigation?: any }) {
  const colors = useThemeColors();
  const query = useShoppingLists();
  const actions = useShoppingActions();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [addingIn, setAddingIn] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ id: string | null; open: boolean }>({ id: null, open: false });
  const [clearTarget, setClearTarget] = useState<ShoppingList | null>(null);
  const [marketsOpen, setMarketsOpen] = useState(false);
  const [addingMarket, setAddingMarket] = useState(false);
  const [undo, setUndo] = useState<Undo | null>(null);

  if (query.isLoading) return <StateView title="Einkauf wird geladen" type="loading" />;
  if (query.isError) return <StateView message={query.error.message} title="Einkauf konnte nicht geladen werden" type="error" />;

  const lists = query.data ?? [];
  const allItems = lists.flatMap((list) => list.items);
  const detailItem = allItems.find((item) => item.id === detail.id) ?? null;

  const showUndo = (text: string, listId: string, items: ShoppingItem[]) => {
    if (items.length) setUndo({ id: Date.now(), items, listId, text });
  };

  const deleteItem = (item: ShoppingItem) => {
    actions.removeItem(item);
    showUndo(`${item.name} gelöscht`, item.shoppingListId, [item]);
  };

  const addItem = (list: ShoppingList, text: string) => {
    const parsed = parseEntry(text);
    if (!parsed.name) return;
    actions.addItem(list.id, { name: parsed.name, quantity: parsed.quantity ?? undefined });
  };

  const commitEdit = (item: ShoppingItem, text: string) => {
    if (!text.trim()) {
      deleteItem(item);
      return;
    }
    const parsed = parseEntry(text);
    const patch: { name?: string; quantity?: string } = {};
    if (parsed.name !== item.name) patch.name = parsed.name;
    if (parsed.quantity && parsed.quantity !== item.quantity) patch.quantity = parsed.quantity;
    if (Object.keys(patch).length) actions.updateItem(item, patch);
  };

  const clear = async (list: ShoppingList, onlyChecked: boolean) => {
    setClearTarget(null);
    const removed = await actions.clearList(list, onlyChecked);
    const text = onlyChecked ? `${removed.length} erledigte bei ${list.name} gelöscht` : `${list.name} geleert`;
    showUndo(text, list.id, removed);
  };

  const createMarket = async (name: string, color: string, openAdd: boolean) => {
    const created = await actions.createList(name, color);
    if (created && openAdd) setAddingIn(created.id);
  };

  const closeDetail = () => setDetail((current) => ({ ...current, open: false }));

  return (
    <>
      <Screen scroll={false}>
        <View style={styles.root}>
          <ScrollView
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <ScreenHeader
              actions={
                <IconButton
                  accessibilityLabel="Märkte bearbeiten"
                  disabled={!lists.length}
                  icon={ArrowUpDown}
                  onPress={() => setMarketsOpen(true)}
                />
              }
              onBack={() => navigation?.goBack()}
              subtitle={summary(lists)}
              title="Einkauf"
            />

            {lists.length ? (
              lists.map((list, index) => (
                <ShoppingSection
                  adding={addingIn === list.id}
                  collapsed={Boolean(collapsed[list.id])}
                  color={marketColor(list, index)}
                  editingId={editingId}
                  key={list.id}
                  list={list}
                  onAdd={addItem}
                  onClear={setClearTarget}
                  onCommit={commitEdit}
                  onDetails={(item) => setDetail({ id: item.id, open: true })}
                  onEndAdd={() => setAddingIn((current) => (current === list.id ? null : current))}
                  onEndEdit={() => setEditingId(null)}
                  onMark={(item) => actions.updateItem(item, { marked: !item.marked })}
                  onStartAdd={(target) => {
                    setEditingId(null);
                    setAddingIn(target.id);
                  }}
                  onStartEdit={(item) => {
                    setAddingIn(null);
                    setEditingId(item.id);
                  }}
                  onToggle={(item) => actions.updateItem(item, { checked: !item.checked })}
                  onToggleCollapse={(target) => setCollapsed((current) => ({ ...current, [target.id]: !current[target.id] }))}
                />
              ))
            ) : (
              <StateView message="Leg unten deinen ersten Markt an, zum Beispiel Lidl oder dm." title="Noch keine Märkte" />
            )}

            {addingMarket ? (
              <NewMarketRow
                color={nextMarketColor(lists)}
                onCreate={(name) => createMarket(name, nextMarketColor(lists), true)}
                onEnd={() => setAddingMarket(false)}
              />
            ) : (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setEditingId(null);
                  setAddingIn(null);
                  setAddingMarket(true);
                }}
                style={({ pressed }) => [styles.addMarket, { borderColor: colors.muted }, pressed && styles.pressed]}
              >
                <Plus color={colors.textSoft} size={18} />
                <Text style={[styles.addMarketText, { color: colors.textSoft }]}>Markt hinzufügen</Text>
              </Pressable>
            )}
          </ScrollView>

          <UndoToast
            onHide={() => setUndo(null)}
            onUndo={() => {
              if (undo) actions.restoreItems(undo.listId, undo.items);
              setUndo(null);
            }}
            toast={undo}
          />
        </View>
      </Screen>

      <ShoppingClearSheet list={clearTarget} onClear={clear} onClose={() => setClearTarget(null)} />

      <ShoppingItemSheet
        item={detailItem}
        lists={lists}
        onClose={closeDetail}
        onDelete={(item) => {
          closeDetail();
          deleteItem(item);
        }}
        onSave={(item, patch) => {
          closeDetail();
          actions.updateItem(item, patch);
        }}
        visible={detail.open && Boolean(detailItem)}
      />

      <ShoppingMarketsSheet
        lists={lists}
        onClose={() => setMarketsOpen(false)}
        onCreate={(name, color) => createMarket(name, color, false)}
        onRemove={(list) => actions.removeList(list.id)}
        onReorder={(ids) => actions.reorderLists(ids)}
        onUpdate={(list, patch) => actions.updateList(list.id, patch)}
        visible={marketsOpen}
      />
    </>
  );
}

function NewMarketRow({ color, onCreate, onEnd }: { color: string; onCreate: (name: string) => void; onEnd: () => void }) {
  const colors = useThemeColors();
  const [name, setName] = useState("");
  // Enter and the blur that follows both end the row, the market must only be created once.
  const done = useRef(false);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    if (name.trim()) onCreate(name.trim());
    onEnd();
  };

  return (
    <View style={[styles.newMarket, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.square, { backgroundColor: color }]} />
      <TextInput
        accessibilityLabel="Name vom neuen Markt"
        autoCapitalize="words"
        autoFocus
        maxLength={120}
        onBlur={finish}
        onChangeText={setName}
        onSubmitEditing={finish}
        placeholder="Neuer Markt, z. B. Edeka"
        placeholderTextColor={colors.muted}
        returnKeyType="done"
        style={[styles.newMarketInput, { color: colors.text }]}
        value={name}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  addMarket: {
    alignItems: "center",
    borderRadius: radius.md,
    borderStyle: "dashed",
    borderWidth: 1.5,
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
    minHeight: 52
  },
  addMarketText: {
    fontSize: 15,
    fontWeight: "600"
  },
  content: {
    gap: spacing.lg,
    paddingBottom: 116
  },
  newMarket: {
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
    paddingVertical: 6
  },
  newMarketInput: {
    ...typography.section,
    flex: 1,
    height: 44,
    minWidth: 0,
    paddingVertical: 0
  },
  pressed: {
    opacity: 0.6
  },
  root: {
    flex: 1
  },
  square: {
    borderRadius: 3,
    height: 10,
    width: 10
  }
});
