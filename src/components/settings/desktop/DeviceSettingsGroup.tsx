import { useEffect, useState } from "react";
import { showAlert } from "../../../store/alert.store";
import { changeDeviceSetting, DeviceSettings, readDeviceSettings } from "../../../web/desktopSettings";
import { Bell, Laptop, LucideIcon, PanelLeft, Plus } from "../../ui/icons";
import { ListGroup, ListRow } from "../../ui/ListGroup";
import { Switch } from "../../ui/Switch";

type Row = { icon: LucideIcon; name: keyof DeviceSettings; subtitle: string; title: string };

const ROWS = {
  reminders: [{ icon: Bell, name: "reminders", subtitle: "Windows-Benachrichtigungen mit Knöpfen, solange die App läuft", title: "Erinnerungen auf diesem PC" }],
  window: [
    { icon: Laptop, name: "autostart", subtitle: "Öffnet sich unsichtbar im Infobereich", title: "Mit Windows starten" },
    { icon: PanelLeft, name: "keepRunning", subtitle: "Erinnerungen kommen auch ohne offenes Fenster", title: "Beim Schließen weiterlaufen" },
    { icon: Plus, name: "quickEntry", subtitle: "Strg Umschalt Leertaste öffnet ein kleines Eingabefeld", title: "Schnelleingabe überall" }
  ]
} satisfies Record<string, Row[]>;

function useDeviceSettings() {
  const [settings, setSettings] = useState<DeviceSettings | null>(null);

  useEffect(() => {
    readDeviceSettings()
      .then(setSettings)
      .catch((error) => console.warn("Einstellungen dieses PCs konnten nicht gelesen werden", error));
  }, []);

  const change = (name: keyof DeviceSettings, value: boolean) => {
    const previous = settings;
    setSettings((current) => current && { ...current, [name]: value });
    changeDeviceSetting(name, value)
      .then(setSettings)
      .catch((error) => {
        console.warn("Einstellung dieses PCs konnte nicht geändert werden", error);
        setSettings(previous);
        showAlert(
          "Einstellung nicht geändert",
          name === "quickEntry" ? "Die Tasten Strg Umschalt Leertaste sind von einem anderen Programm belegt." : "Windows hat die Änderung abgelehnt."
        );
      });
  };

  return { change, settings };
}

/** The switches that only belong to this PC. `group` picks those of the window or the one of the reminders. */
export function DeviceSettingsGroup({ group }: { group: keyof typeof ROWS }) {
  const { change, settings } = useDeviceSettings();

  return (
    <ListGroup>
      {ROWS[group].map(({ icon, name, subtitle, title }) => (
        <ListRow
          icon={icon}
          key={name}
          right={<Switch accessibilityLabel={title} disabled={!settings} onChange={(value) => change(name, value)} value={settings?.[name] ?? false} />}
          subtitle={subtitle}
          title={title}
        />
      ))}
    </ListGroup>
  );
}
