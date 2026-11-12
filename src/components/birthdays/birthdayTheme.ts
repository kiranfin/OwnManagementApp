import { useThemeStore } from "../../store/theme.store";

/** Identity color of the Geburtstage module (same as the tile in Module). */
export const BIRTHDAY_COLOR = "#F43F5E";

export function useBirthdayColors() {
  const dark = useThemeStore((state) => state.mode) === "dark";

  return {
    fill: BIRTHDAY_COLOR,
    soft: dark ? "rgba(244, 63, 94, 0.2)" : "#FFE4E9",
    text: dark ? "#FDA4AF" : "#BE123C"
  };
}
