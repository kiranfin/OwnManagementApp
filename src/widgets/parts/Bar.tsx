import { FlexWidget, HexColor } from "react-native-android-widget";
import { Row } from "./blocks";

const BAR_HEIGHT = 8;
const PERCENT = 100;

/** Bar of a share in whole percent: the fill, then the rest of the track. */
export function Bar({ fill, percent, track }: { fill: HexColor; percent: number; track: HexColor }) {
  return (
    <Row style={{ backgroundColor: track, borderRadius: BAR_HEIGHT / 2, height: BAR_HEIGHT }}>
      {percent > 0 ? <FlexWidget style={{ backgroundColor: fill, borderRadius: BAR_HEIGHT / 2, flex: percent, height: BAR_HEIGHT }} /> : null}
      {percent < PERCENT ? <FlexWidget style={{ flex: PERCENT - percent, height: BAR_HEIGHT }} /> : null}
    </Row>
  );
}
