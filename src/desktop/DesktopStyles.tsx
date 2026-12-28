import { fonts } from "../theme/fonts";
import { useTokens } from "../theme/useTokens";

/**
 * What only a mouse and a keyboard need, and what the web build gets wrong by itself: hover on everything that can be
 * clicked, a focus ring in the accent color, thin scrollbars and Figtree in the inputs (the browser gives them its own font).
 */
export function DesktopStyles() {
  const tokens = useTokens();
  const hover = `color-mix(in srgb, ${tokens.ink} 6%, transparent)`;

  return (
    <style>{`
      * { scrollbar-color: ${tokens.lineStrong} transparent; scrollbar-width: thin; }
      body { background-color: ${tokens.paper}; }
      :is(button, [role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"], [role="tab"], [role="menuitem"]):not([aria-disabled="true"]):hover {
        background-image: linear-gradient(${hover}, ${hover});
      }
      :focus-visible:not(.outline-none) { outline: 2px solid ${tokens.accent}; outline-offset: 1px; }
      input, textarea { font-family: ${fonts.regular}, sans-serif !important; resize: none; }
      [data-todo-row] [data-more] { opacity: 0; }
      [data-todo-row]:is(:hover, :focus-within) [data-more] { opacity: 1; }
    `}</style>
  );
}
