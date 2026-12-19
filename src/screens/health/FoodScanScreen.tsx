import { CameraView, useCameraPermissions } from "expo-camera";
import { useRef, useState } from "react";
import { Linking, View } from "react-native";
import { nutritionApi } from "../../api/nutrition.api";
import { FoodAmountSheet } from "../../components/health/FoodAmountSheet";
import { Button } from "../../components/ui/Button";
import { Flashlight } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { LoadingIndicator } from "../../components/ui/LoadingIndicator";
import { SafeArea } from "../../components/ui/SafeArea";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { useNutritionActions } from "../../hooks/useNutritionActions";
import { useHealthNavigation, useHealthRoute } from "../../navigation/healthRoutes";
import { useAuthStore } from "../../store/auth.store";
import { Food } from "../../types";
import { userErrorMessage } from "../../utils/errors";

const BARCODE_TYPES = ["ean13", "ean8", "upc_a", "upc_e"] as const;

type Lookup = { code: string; message: string };

/** Scans the barcode of a product, looks it up (own foods first, then Open Food Facts) and opens the amount sheet. */
export function FoodScanScreen() {
  const navigation = useHealthNavigation();
  const { day, meal } = useHealthRoute<"FoodScan">().params;
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [food, setFood] = useState<Food | null>(null);
  const [failed, setFailed] = useState<Lookup | null>(null);
  const [looking, setLooking] = useState(false);
  // The camera reports the same code many times per second, so only one lookup runs at a time.
  const busy = useRef(false);
  const actions = useNutritionActions();

  const lookup = async (code: string) => {
    if (busy.current) return;
    busy.current = true;
    setLooking(true);
    try {
      setFood(await nutritionApi.barcode(token, code));
    } catch (error) {
      setFailed({ code, message: userErrorMessage(error) });
    } finally {
      setLooking(false);
    }
  };

  const reset = () => {
    setFailed(null);
    setFood(null);
    busy.current = false;
  };

  if (!permission) return <StateView title="Kamera wird vorbereitet" type="loading" />;

  if (!permission.granted) {
    return (
      <SafeArea className="flex-1 bg-paper">
        <View className="p-4">
          <ScreenHeader onBack={() => navigation.goBack()} title="Barcode scannen" />
        </View>
        <StateView
          actionLabel={permission.canAskAgain ? "Kamera erlauben" : "Einstellungen öffnen"}
          message="Die Kamera wird nur zum Scannen von Barcodes genutzt, es wird nichts gespeichert."
          onAction={() => (permission.canAskAgain ? void requestPermission() : void Linking.openSettings())}
          title="Kamera nicht erlaubt"
        />
      </SafeArea>
    );
  }

  return (
    <SafeArea className="flex-1 bg-ink">
      <CameraView barcodeScannerSettings={{ barcodeTypes: [...BARCODE_TYPES] }} enableTorch={torch} onBarcodeScanned={failed || food ? undefined : (result) => void lookup(result.data)} style={{ flex: 1 }} />
      <View className="absolute inset-x-0 top-0 p-4 pt-14">
        <ScreenHeader actions={<IconButton accessibilityLabel={torch ? "Licht ausschalten" : "Licht einschalten"} active={torch} icon={Flashlight} onPress={() => setTorch((on) => !on)} />} onBack={() => navigation.goBack()} title="Barcode scannen" />
      </View>
      <View className="absolute inset-x-0 bottom-0 items-center gap-3 p-6 pb-10">
        {failed ? (
          <View className="w-full gap-3 rounded-md bg-surface p-4">
            <Text variant="h6">{failed.message}</Text>
            <Button block onPress={reset} variant="secondary">Erneut scannen</Button>
            <Button block onPress={() => navigation.replace("CustomFood", { barcode: failed.code })}>Eigenes Lebensmittel anlegen</Button>
          </View>
        ) : looking ? (
          <View className="items-center gap-3 rounded-md bg-surface px-6 py-4">
            <LoadingIndicator />
            <Text variant="h6">Produkt wird gesucht</Text>
          </View>
        ) : (
          <Text className="text-paper" variant="body">Halte den Barcode in den Bildausschnitt</Text>
        )}
      </View>
      <FoodAmountSheet
        food={food}
        meal={meal}
        // The entry is already in the diary when `addEntry` starts, so the screen closes at once. A failure rolls it back with an alert.
        onAdd={(scanned, entry) => {
          setFood(null);
          void actions.addEntry(scanned, { day, ...entry });
          navigation.goBack();
        }}
        onClose={reset}
      />
    </SafeArea>
  );
}
