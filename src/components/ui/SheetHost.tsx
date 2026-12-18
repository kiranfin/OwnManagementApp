import { StyleSheet, View } from "react-native";
import { useSheetHostStore } from "../../store/sheetHost.store";

/**
 * Draws every open `BottomSheet`. It sits in the app root above the navigator, so a sheet covers the whole screen including the
 * tab bar, which a native window (`Modal`) did not reliably do on every phone. The root toast host sits after it and stays on top.
 */
export function SheetHost() {
  const layers = useSheetHostStore((state) => state.layers);

  return (
    <>
      {layers.map((layer) => (
        <View key={layer.id} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          {layer.node}
        </View>
      ))}
    </>
  );
}
