import { FlexWidget, HexColor } from "react-native-android-widget";

type CheckProps = {
  /** Click action sent to the headless task, with the id of the thing that is ticked. */
  action: string;
  actionData: Record<string, unknown>;
  borderColor: HexColor;
  checked?: boolean;
  fillColor?: HexColor;
  label: string;
};

/** Touch area around the box: 44dp wide and as high as its row, so the small check is easy to hit. */
function CheckArea({ action, actionData, children, height, label }: Pick<CheckProps, "action" | "actionData" | "label"> & { children: React.ReactNode; height: number }) {
  return (
    <FlexWidget accessibilityLabel={label} clickAction={action} clickActionData={actionData} style={{ alignItems: "center", height, justifyContent: "center", width: 40 }}>
      {children}
    </FlexWidget>
  );
}

/** The round 18dp check of todo and household rows. */
export function RoundCheck({ action, actionData, borderColor, height, label }: Omit<CheckProps, "checked" | "fillColor"> & { height: number }) {
  return (
    <CheckArea action={action} actionData={actionData} height={height} label={label}>
      <FlexWidget style={{ borderColor, borderRadius: 9, borderWidth: 2, height: 18, width: 18 }} />
    </CheckArea>
  );
}

/** The square 18dp check of shopping rows, filled when the item is ticked. */
export function SquareCheck({ action, actionData, borderColor, checked, fillColor, height, label }: CheckProps & { height: number }) {
  return (
    <CheckArea action={action} actionData={actionData} height={height} label={label}>
      <FlexWidget style={{ backgroundColor: checked ? fillColor : undefined, borderColor, borderRadius: 6, borderWidth: 2, height: 18, width: 18 }} />
    </CheckArea>
  );
}
