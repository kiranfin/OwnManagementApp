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
  /** Width divided by height of the picture itself (measured, or the usual ratio of the module). */
  ratio: number;
  /** Link to the picture, a gray tile with the icon without one. */
  url: string | null;
  width: number;
  /** Color of the tile behind the icon, the page color of the card the photo sits on. */
  background?: WidgetColors["sunken"];
};

type Size = { height: number; width: number };

/**
 * The size to load a picture with `ratio` at so it covers `box`. The library scales the picture to exactly the size it
 * is given and only then crops, so a size in the box's own ratio would squash the picture.
 */
export function coverSize(box: Size, ratio: number): Size {
  return box.width / box.height > ratio ? { height: Math.round(box.width / ratio), width: box.width } : { height: box.height, width: Math.round(box.height * ratio) };
}

/** A photo or cover of the given size, cropped to fill it without squashing. The frame clips it to the radius. */
export function Photo({ background, colors, height, icon, radius, ratio, url, width }: PhotoProps) {
  if (url) {
    const image = coverSize({ height, width }, ratio);
    return (
      <FlexWidget style={{ borderRadius: radius, height, overflow: "hidden", width }}>
        <ImageWidget image={url as ImageWidgetSource} imageHeight={image.height} imageWidth={image.width} resizeMode="cover" style={{ height, width }} />
      </FlexWidget>
    );
  }
  return (
    <FlexWidget style={{ alignItems: "center", backgroundColor: background ?? colors.sunken, borderRadius: radius, height, justifyContent: "center", width }}>
      <Icon color={colors.faint} icon={icon} size={Math.min(24, Math.floor(Math.min(width, height) / 2))} />
    </FlexWidget>
  );
}
