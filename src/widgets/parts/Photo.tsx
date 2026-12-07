import { FlexWidget, ImageWidget } from "react-native-android-widget";
import type { ImageWidgetSource } from "react-native-android-widget";
import type { WidgetIcon } from "../icons";
import { WidgetColors } from "../theme";
import { Icon } from "./blocks";

type PhotoProps = {
  colors: WidgetColors;
  height: number;
  /** Shown on the gray tile when there is no picture. */
  icon: WidgetIcon;
  /** Corner radius of the photo. */
  radius: number;
  /** Link to the picture, a gray tile with the icon without one. */
  url: string | null;
  width: number;
  /** Color of the tile behind the icon, the page color of the card the photo sits on. */
  background?: WidgetColors["sunken"];
};

/** A photo or cover of the given size, cropped to fill it. */
export function Photo({ background, colors, height, icon, radius, url, width }: PhotoProps) {
  if (url) {
    return <ImageWidget image={url as ImageWidgetSource} imageHeight={height} imageWidth={width} radius={radius} resizeMode="cover" style={{ height, width }} />;
  }
  return (
    <FlexWidget style={{ alignItems: "center", backgroundColor: background ?? colors.sunken, borderRadius: radius, height, justifyContent: "center", width }}>
      <Icon color={colors.faint} icon={icon} size={Math.min(24, Math.floor(Math.min(width, height) / 2))} />
    </FlexWidget>
  );
}
