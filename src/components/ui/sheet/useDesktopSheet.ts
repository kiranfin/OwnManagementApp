import { useEffect, useId, useRef } from "react";
import { useEscape } from "../../../desktop/escape";
import { Overlay, useShellStore } from "../../../desktop/shell.store";

type DesktopSheetOptions = {
  close: () => void;
  kind: Overlay["kind"];
  open: boolean;
};

/**
 * What a sheet of the Windows app needs besides its look: it tells the shell that it is open, closes on Esc, takes the focus
 * and gives it back when it closes. Returns the id the sheet has to carry.
 */
export function useDesktopSheet({ close, kind, open }: DesktopSheetOptions) {
  const id = `sheet-${useId()}`;
  const before = useRef<Element | null>(null);
  useEscape(open, close);

  useEffect(() => {
    if (!open) return undefined;
    before.current = document.activeElement;
    useShellStore.getState().addOverlay({ close, id, kind });
    // The sheet is drawn by the host one frame later. An input with autofocus inside it keeps the focus.
    const frame = requestAnimationFrame(() => {
      const sheet = document.getElementById(id);
      if (sheet && !sheet.contains(document.activeElement)) sheet.focus();
    });

    return () => {
      cancelAnimationFrame(frame);
      useShellStore.getState().removeOverlay(id);
      const previous = before.current;
      // After the shell took the lock off, only then can the element behind the dialog be focused again.
      setTimeout(() => (previous as HTMLElement | null)?.focus?.(), 0);
    };
  }, [close, id, kind, open]);

  return id;
}
