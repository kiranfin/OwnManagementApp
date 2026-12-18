import { useEffect, useRef, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { ShoppingClearSheet } from "../../components/shopping/ShoppingClearSheet";
import { ShoppingItemSheet } from "../../components/shopping/ShoppingItemSheet";
import { ShoppingMarketsSheet } from "../../components/shopping/ShoppingMarketsSheet";
import { ShoppingSection } from "../../components/shopping/ShoppingSection";
import { ArrowUpDown, Plus, RotateCcw, ShoppingBasket } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { Toast, ToastValue } from "../../components/ui/Toast";
import { useHousehold } from "../../hooks/useHousehold";
import { useShoppingActions, useShoppingLists } from "../../hooks/useShopping";
import { useShoppingOutboxStore } from "../../store/shoppingOutbox.store";
import { useTokens } from "../../theme/useTokens";
import { ShoppingItem, ShoppingList } from "../../types";
import { marketColor, nextMarketColor, parseEntry } from "../../utils/shopping";

type Undo = ToastValue & { items: ShoppingItem[]; listId: string };

function summary(lists: ShoppingList[]) {
  if (!lists.length) return "Noch keine Märkte";
  const open = lists.reduce((sum, list) => sum + list.items.filter((item) => !item.checked).length, 0);
  return `${open} offen in ${lists.length} ${lists.length === 1 ? "Markt" : "Märkten"}`;
}

type ShoppingScreenProps = {
  navigation?: { goBack(): void };
  /** `create` starts a new entry right away, in the market `market` or else the first one (the widget's add button). */
  route?: { params?: { create?: boolean; market?: string } };
};

export function ShoppingScreen({ navigation, route }: ShoppingScreenProps) {
  const tokens = useTokens();
  const query = useShoppingLists({ poll: true });
  const inHousehold = Boolean(useHousehold().household);
  const actions = useShoppingActions();
  const notice = useShoppingOutboxStore((state) => state.notice);
  const dismissNotice = useShoppingOutboxStore((state) => state.dismissNotice);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [addingIn, setAddingIn] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ id: string | null; open: boolean }>({ id: null, open: false });
  const [clearTarget, setClearTarget] = useState<ShoppingList | null>(null);
  const [marketsOpen, setMarketsOpen] = useState(false);
  /** Market the sheet opens in edit mode, null when it opens from the header. */
  const [marketsEditId, setMarketsEditId] = useState<string | null>(null);
  const [addingMarket, setAddingMarket] = useState(false);
  const [undo, setUndo] = useState<Undo | null>(null);
  const params = route?.params;
  const handledParams = useRef<typeof params>(undefined);

  // The link may arrive before the lists are loaded, so the entry starts once they are there, once per link.
  useEffect(() => {
    if (!params?.create || !query.data?.length || handledParams.current === params) return;
    handledParams.current = params;
    const target = query.data.find((list) => list.id === params.market) ?? query.data[0];
    setAddingIn(target.id);
  }, [params, query.data]);

  if (query.isLoading) return <StateView title="Einkauf wird geladen" type="loading" />;
  if (query.isError && !query.data) {
    return <StateView actionLabel="Erneut versuchen" message={query.error.message} onAction={() => query.refetch()} title="Einkauf konnte nicht geladen werden" type="error" />;
  }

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

  // New markets are shared by default while in a household. The sheet can switch that per market.
  const createMarket = async (name: string, color: string, openAdd: boolean, shared: boolean = inHousehold) => {
    const created = await actions.createList(name, color, inHousehold ? shared : undefined);
    if (created && openAdd) setAddingIn(created.id);
  };

  const closeDetail = () => setDetail((current) => ({ ...current, open: false }));

  return (
    <>
      <View className="flex-1">
        <Screen>
            <ScreenHeader
              actions={
                <IconButton
                  accessibilityLabel="Märkte bearbeiten"
                  disabled={!lists.length}
                  icon={ArrowUpDown}
                  onPress={() => {
                    setMarketsEditId(null);
                    setMarketsOpen(true);
                  }}
                />
              }
              onBack={() => navigation?.goBack()}
              subtitle={summary(lists)}
              title="Einkauf"
            />
            <StaleNotice query={query} />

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
                  onEdit={(target) => {
                    setMarketsEditId(target.id);
                    setMarketsOpen(true);
                  }}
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
              <StateView icon={ShoppingBasket} message="Leg unten deinen ersten Markt an, zum Beispiel Lidl oder dm." title="Noch keine Märkte" />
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
                className="min-h-[52px] flex-row items-center justify-center gap-2 rounded-md border-[1.5px] border-dashed border-line-strong active:opacity-60"
              >
                <Plus color={tokens.inkSoft} size={18} />
                <Text tone="soft" variant="label">
                  Markt hinzufügen
                </Text>
              </Pressable>
            )}
        </Screen>

        <View className="absolute inset-x-4 bottom-0">
          <Toast
            actionIcon={RotateCcw}
            actionLabel="Rückgängig"
            onAction={() => {
              if (undo) actions.restoreItems(undo.listId, undo.items);
              setUndo(null);
            }}
            onHide={() => setUndo(null)}
            toast={undo}
          />
          <Toast onHide={dismissNotice} toast={undo ? null : notice} />
        </View>
      </View>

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
        editListId={marketsEditId}
        lists={lists}
        onClose={() => setMarketsOpen(false)}
        onCreate={(name, color, shared) => createMarket(name, color, false, shared)}
        onRemove={(list) => actions.removeList(list.id)}
        onReorder={(ids) => actions.reorderLists(ids)}
        onUpdate={(list, patch) => actions.updateList(list.id, patch)}
        showShared={inHousehold}
        visible={marketsOpen}
      />
    </>
  );
}

function NewMarketRow({ color, onCreate, onEnd }: { color: string; onCreate: (name: string) => void; onEnd: () => void }) {
  const tokens = useTokens();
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
    <View className="flex-row items-center gap-2.5 rounded-md border border-line bg-surface py-1.5 pl-4 pr-2">
      <View className="size-2.5 rounded-[3px]" style={{ backgroundColor: color }} />
      <TextInput
        accessibilityLabel="Name vom neuen Markt"
        autoCapitalize="words"
        autoFocus
        maxLength={120}
        onBlur={finish}
        onChangeText={setName}
        onSubmitEditing={finish}
        placeholder="Neuer Markt, z. B. Edeka"
        placeholderTextColor={tokens.inkMuted}
        returnKeyType="done"
        className="h-11 min-w-0 flex-1 text-[17px] font-bold text-ink"
        value={name}
      />
    </View>
  );
}

