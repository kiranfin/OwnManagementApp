import { PropsWithChildren } from "react";

/** Something with a right click menu of its own. It adds no box, so the layout stays that of its children. */
export function ContextTarget({ children, onMenu }: PropsWithChildren<{ onMenu: (x: number, y: number) => void }>) {
  return (
    <div
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onMenu(event.clientX, event.clientY);
      }}
      style={{ display: "contents" }}
    >
      {children}
    </div>
  );
}
