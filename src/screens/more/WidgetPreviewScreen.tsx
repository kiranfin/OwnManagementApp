import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { WidgetPreview } from "react-native-android-widget";
import { Screen } from "../../components/layout/Screen";
import { WidgetDiagnostics } from "../../components/widgets/WidgetDiagnostics";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Segmented } from "../../components/ui/Segmented";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { useThemeStore } from "../../store/theme.store";
import { loadWidgetContext } from "../../widgets/environment";
import { WIDGET_SIZE_ORDER, WIDGET_SIZES_DP } from "../../widgets/layout";
import { WIDGET_NAMES, WIDGETS, WidgetName } from "../../widgets/registry";
import { widgetColors } from "../../widgets/theme";
import type { WidgetRenderer } from "../../widgets/types";

type Mode = "dark" | "light";
type Renderers = Partial<Record<WidgetName, WidgetRenderer>>;

const MODE_OPTIONS = [
  { label: "Hell", value: "light" as const },
  { label: "Dunkel", value: "dark" as const }
];

type Loaded = { error: string | null; renderers: Renderers };

/** Loads every widget with the real loaders (the same data the home screen widget gets) in the chosen theme. */
function useWidgetRenderers(mode: Mode): Loaded | null {
  const accent = useThemeStore((state) => state.accent);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const context = await loadWidgetContext();
      if (!context) return { error: "Nicht angemeldet", renderers: {} };
      const themed = { ...context, colors: widgetColors(mode, accent) };
      const entries = await Promise.all(WIDGET_NAMES.map(async (name) => [name, await WIDGETS[name].fresh(themed)] as const));
      return { error: null, renderers: Object.fromEntries(entries) as Renderers };
    })()
      .then((result) => !cancelled && setLoaded(result))
      .catch((error) => {
        console.error("Widget-Vorschau konnte nicht geladen werden", error);
        if (!cancelled) setLoaded({ error: "Die Widgets konnten nicht geladen werden", renderers: {} });
      });
    return () => {
      cancelled = true;
    };
  }, [accent, mode]);

  return loaded;
}

function WidgetSizes({ name, render }: { name: WidgetName; render: WidgetRenderer }) {
  return (
    <View className="gap-3">
      <Text variant="h5">{name}</Text>
      {WIDGET_SIZE_ORDER.map((size) => {
        const { height, width } = WIDGET_SIZES_DP[size];
        return (
          <View className="gap-1" key={size}>
            <Text tone="muted" variant="labelS">
              {size}
            </Text>
            <WidgetPreview height={height} renderWidget={render} width={width} />
          </View>
        );
      })}
    </View>
  );
}

/** Widget log and redraw button in every build. In development also every widget in all five sizes, to check the layouts without placing them on the home screen. */
export function WidgetPreviewScreen({ navigation }: { navigation: { goBack(): void } }) {
  return (
    <Screen scroll={false}>
      <ScreenHeader onBack={() => navigation.goBack()} subtitle={__DEV__ ? "Protokoll und alle Größen" : "Protokoll"} title="Widgets" />
      <ScrollView contentContainerClassName="gap-6 pb-10">
        <WidgetDiagnostics />
        {__DEV__ ? <AllSizes /> : null}
      </ScrollView>
    </Screen>
  );
}

function AllSizes() {
  const [mode, setMode] = useState<Mode>(useThemeStore.getState().mode);
  const loaded = useWidgetRenderers(mode);

  return (
    <View className="gap-4">
      <Segmented onChange={setMode} options={MODE_OPTIONS} value={mode} />
      {!loaded ? <StateView title="Widgets werden geladen" type="loading" /> : null}
      {loaded?.error ? <StateView message={loaded.error} title="Keine Vorschau" type="error" /> : null}
      {loaded && !loaded.error
        ? WIDGET_NAMES.map((name) => {
            const render = loaded.renderers[name];
            return render ? <WidgetSizes key={name} name={name} render={render} /> : null;
          })
        : null}
    </View>
  );
}
