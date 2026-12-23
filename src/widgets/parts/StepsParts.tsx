import { HexColor, SvgWidget } from "react-native-android-widget";

const FULL = 100;

/** The steps ring as an SVG string (widgets cannot draw React Native SVG): track, then the share from the top. */
export function StepsRing({ color, percent, size, stroke, track }: { color: HexColor; percent: number; size: number; stroke: number; track: HexColor }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const filled = (Math.min(FULL, Math.max(0, percent)) / FULL) * circumference;
  const center = size / 2;
  const arc =
    filled > 0
      ? `<circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${filled} ${circumference}" transform="rotate(-90 ${center} ${center})"/>`
      : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="${track}" stroke-width="${stroke}"/>${arc}</svg>`;
  return <SvgWidget svg={svg} style={{ height: size, width: size }} />;
}
