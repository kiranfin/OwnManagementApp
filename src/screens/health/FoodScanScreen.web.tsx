import { View } from "react-native";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StateView } from "../../components/ui/StateView";
import { useHealthNavigation } from "../../navigation/healthRoutes";

/** The window has no barcode scan. Only a typed link could lead here, so it just says where the scan is. */
export function FoodScanScreen() {
  const navigation = useHealthNavigation();

  return (
    <View className="flex-1 gap-4 bg-paper px-7 py-5">
      <ScreenHeader onBack={() => navigation.goBack()} title="Barcode scannen" />
      <StateView message="Den Barcode scannst du in der App auf dem Handy." title="Nur am Handy" />
    </View>
  );
}
