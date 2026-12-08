import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { clearWidgetLog, readWidgetLog } from "../../widgets/widgetLog";
import { updateAllWidgets } from "../../widgets/updates";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Text } from "../ui/Text";

/**
 * What the widgets did lately (added, drawn, failed), and a button that draws all of them again. The widgets run
 * without the app, so this log is how a widget that stays empty can be traced.
 */
export function WidgetDiagnostics() {
  const [lines, setLines] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(() => {
    readWidgetLog()
      .then(setLines)
      .catch((error: unknown) => console.warn("Widget-Protokoll konnte nicht gelesen werden", error));
  }, []);

  useEffect(reload, [reload]);

  const redraw = async () => {
    setBusy(true);
    try {
      await updateAllWidgets("fresh");
    } finally {
      setBusy(false);
      reload();
    }
  };

  const clear = () => {
    clearWidgetLog()
      .then(reload)
      .catch((error: unknown) => console.warn("Widget-Protokoll konnte nicht geleert werden", error));
  };

  return (
    <Card>
      <Text variant="h5">Protokoll</Text>
      <View className="flex-row gap-2">
        <Button loading={busy} onPress={() => void redraw()} size="sm">
          Alle neu zeichnen
        </Button>
        <Button onPress={reload} size="sm" variant="outline">
          Aktualisieren
        </Button>
        <Button onPress={clear} size="sm" variant="ghost">
          Leeren
        </Button>
      </View>
      {lines.length ? (
        [...lines].reverse().map((line, index) => (
          <Text key={`${index}-${line}`} tone="muted" variant="labelS">
            {line}
          </Text>
        ))
      ) : (
        <Text tone="muted" variant="labelS">
          Noch nichts protokolliert
        </Text>
      )}
    </Card>
  );
}
