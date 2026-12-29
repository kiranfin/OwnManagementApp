import { ShoppingScreenState } from "../../screens/shopping/useShoppingScreen";
import { ShoppingClearSheet } from "./ShoppingClearSheet";
import { ShoppingItemSheet } from "./ShoppingItemSheet";
import { ShoppingMarketsSheet } from "./ShoppingMarketsSheet";

/** The sheets of Einkauf: clear a market, edit an entry and manage the markets. */
export function ShoppingSheets({ screen }: { screen: ShoppingScreenState }) {
  const { actions, clear, clearTarget, closeDetail, createMarket, deleteItem, detail, detailItem, inHousehold, lists } = screen;
  const { marketsEditId, marketsOpen, setClearTarget, setMarketsOpen } = screen;

  return (
    <>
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
