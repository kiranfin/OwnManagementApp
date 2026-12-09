import { useMemo, useState } from "react";
import { View } from "react-native";
import { ModuleEditList } from "../../components/more/ModuleEditList";
import { ModuleGrid } from "../../components/more/ModuleGrid";
import { Module, moduleIds, modules } from "../../components/more/modules";
import { Screen } from "../../components/layout/Screen";
import { ArrowUpDown, Check } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Text } from "../../components/ui/Text";
import { useServerAccess } from "../../hooks/useServer";
import { useModuleLayoutStore } from "../../store/moduleLayout.store";
import { normalizeModuleOrder } from "../../utils/moduleLayout";

type MoreNavigation = { navigate(route: string): void };

const modulesById = new Map(modules.map((module) => [module.id, module]));

/** Module: tiles for every module, in the saved order. Edit mode reorders them and hides the ones that are not needed. */
export function MoreScreen({ navigation }: { navigation: MoreNavigation }) {
  const serverAccess = useServerAccess();
  const layout = useModuleLayoutStore();
  const [editing, setEditing] = useState(false);
  // Owner only modules are left out for everyone else, also in edit mode.
  const ordered = useMemo(() => {
    const allowed = (module: Module) => !module.ownerOnly || serverAccess.data?.allowed;
    return normalizeModuleOrder(layout.order, moduleIds)
      .map((id) => modulesById.get(id))
      .filter((module): module is Module => module !== undefined && Boolean(allowed(module)));
  }, [layout.order, serverAccess.data?.allowed]);
  const shown = ordered.filter((module) => !layout.hidden.includes(module.id));
  const available = shown.filter((module) => module.route);
  const upcoming = shown.filter((module) => !module.route);

  return (
    <Screen>
      <ScreenHeader
        actions={<IconButton accessibilityLabel={editing ? "Anordnen beenden" : "Module anordnen"} active={editing} icon={editing ? Check : ArrowUpDown} onPress={() => setEditing((value) => !value)} />}
        title="Module"
      />

      {editing ? (
        <ModuleEditList
          hidden={layout.hidden}
          items={ordered}
          onMove={(id, direction) => layout.move(id, direction, ordered.map((module) => module.id))}
          onReset={layout.reset}
          onToggleHidden={layout.toggleHidden}
        />
      ) : (
        <>
          {shown.length === 0 ? (
            <Text tone="muted" variant="body">
              Alle Module sind ausgeblendet. Über den Knopf oben rechts kannst du sie wieder einblenden.
            </Text>
          ) : null}

          {available.length > 0 ? <ModuleGrid items={available} onOpen={(route) => navigation.navigate(route)} /> : null}

          {upcoming.length > 0 ? (
            <View className="gap-2">
              <Text className="px-1" variant="h5">
                Bald verfügbar
              </Text>
              <ModuleGrid items={upcoming} />
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}
