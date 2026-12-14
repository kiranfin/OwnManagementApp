/** Names of the taps that are handled inside the widget task (everything else opens a link). */
export const CLICK_ACTIONS = {
  addWater: "ADD_WATER",
  refreshTransit: "REFRESH_TRANSIT",
  tickEpisode: "TICK_EPISODE",
  tickHousehold: "TICK_HOUSEHOLD",
  tickNoteItem: "TICK_NOTE_ITEM",
  tickShoppingItem: "TICK_SHOPPING_ITEM",
  tickTodo: "TICK_TODO",
  tickUniDeadline: "TICK_UNI_DEADLINE"
} as const;

export type ClickActionName = (typeof CLICK_ACTIONS)[keyof typeof CLICK_ACTIONS];
