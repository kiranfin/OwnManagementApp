import { FlexWidget, HexColor } from "react-native-android-widget";
import { CLICK_ACTIONS } from "../clickActions";
import { GLASS_ML } from "../../utils/nutrition";
import { Gap, Icon } from "./blocks";
import { Label } from "./Label";

type WaterButtonProps = { background: HexColor; color: HexColor; compact?: boolean };

/** "+ 250 ml": adds a glass of water without opening the app. */
export function WaterButton({ background, color, compact }: WaterButtonProps) {
  return (
    <FlexWidget
      accessibilityLabel={`${GLASS_ML} ml Wasser eintragen`}
      clickAction={CLICK_ACTIONS.addWater}
      clickActionData={{ id: "water" }}
      style={{ alignItems: "center", backgroundColor: background, borderRadius: 22, flexDirection: "row", height: 44, justifyContent: "center", paddingHorizontal: compact ? 12 : 16, width: "wrap_content" }}
    >
      <Icon color={color} icon="plus" size={16} />
      <Gap width={4} />
      <Label color={color} lineHeight={18} size={14} text={`${GLASS_ML} ml`} weight={600} />
    </FlexWidget>
  );
}
