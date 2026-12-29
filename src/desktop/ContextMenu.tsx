import { KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { Text } from "../components/ui/Text";
import { useTokens } from "../theme/useTokens";
import { MenuItem, useContextMenuStore } from "./contextMenu.store";
import { useEscape } from "./escape";

const MENU_WIDTH = 252;
/** Distance the menu keeps from the edges of the window. */
const EDGE = 8;

function Item({ item, onSelect }: { item: MenuItem; onSelect: (item: MenuItem) => void }) {
  const tokens = useTokens();
  const Icon = item.icon;

  return (
    <Pressable accessibilityRole="menuitem" className="h-9 flex-row items-center gap-2.5 rounded-xs px-2.5" onPress={() => onSelect(item)}>
      <Icon color={item.danger ? tokens.dangerText : tokens.inkSoft} size={16} />
      <Text numberOfLines={1} tone={item.danger ? "danger" : "ink"} variant="bodyS">
        {item.label}
      </Text>
    </Pressable>
  );
}

/** Moves the focus through the menu with the arrow keys. */
function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  event.preventDefault();
  const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'));
  const from = items.indexOf(document.activeElement as HTMLElement);
  items[(from + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
}

/** The menu of a right click, opened through `useContextMenuStore`. A click beside it or Esc closes it. */
export function ContextMenu() {
  const menu = useContextMenuStore((state) => state.menu);
  const close = useContextMenuStore((state) => state.close);
  const card = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  useEscape(menu !== null, close);

  // Placed at the pointer, moved back inside when it would reach over the edge of the window.
  useLayoutEffect(() => {
    if (!menu || !card.current) return;
    const { height } = card.current.getBoundingClientRect();
    setPosition({ left: Math.max(EDGE, Math.min(menu.x, window.innerWidth - MENU_WIDTH - EDGE)), top: Math.max(EDGE, Math.min(menu.y, window.innerHeight - height - EDGE)) });
  }, [menu]);

  useEffect(() => {
    if (menu) card.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [menu]);

  if (!menu) return null;

  const select = (item: MenuItem) => {
    close();
    item.onSelect();
  };

  return (
    <div
      onClick={close}
      onContextMenu={(event) => {
        event.preventDefault();
        close();
      }}
      style={{ inset: 0, position: "fixed", zIndex: 20 }}
    >
      <div onClick={(event) => event.stopPropagation()} onKeyDown={moveFocus} ref={card} role="menu" style={{ ...position, position: "fixed", width: MENU_WIDTH }}>
        <View className="rounded-sm border border-line bg-surface p-1 shadow-lg">
          {menu.items.map((item) => (
            <Item item={item} key={item.label} onSelect={select} />
          ))}
        </View>
      </div>
    </div>
  );
}
