import { useState } from "react";
import { View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { Screen } from "../../components/layout/Screen";
import { UniFailingNotice } from "../../components/uni/UniFailingNotice";
import { UniFeedForm } from "../../components/uni/UniFeedForm";
import { UniFeedRow } from "../../components/uni/UniFeedRow";
import { UniSetupIntro } from "../../components/uni/UniSetupIntro";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { ListGroup, ListRow } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { Switch } from "../../components/ui/Switch";
import { Text } from "../../components/ui/Text";
import { useUniActions } from "../../hooks/useUniActions";
import { useUniFeeds, useUniLinks, useUniSettings } from "../../hooks/useUni";
import { UniSource } from "../../types";
import { groupLinks } from "../../utils/uni";
import { REMINDER_OPTIONS, uniSourceName } from "../../utils/uniFeeds";

const SOURCES: UniSource[] = ["CAMPUS", "ILIAS"];

function SectionTitle({ children }: { children: string }) {
  return (
    <Text className="px-1 pb-2" tone="muted" variant="labelS">
      {children}
    </Text>
  );
}

type UniSettingsScreenProps = { navigation: { goBack(): void; navigate(route: "UniAssign"): void } };

/**
 * Uni settings: the two calendar links (setup or connected), syncing, the ILIAS assign entry, the deadline reminder
 * and the two push switches. Without any link the screen is the setup with the two steps.
 */
export function UniSettingsScreen({ navigation }: UniSettingsScreenProps) {
  const feeds = useUniFeeds();
  const settings = useUniSettings();
  const links = useUniLinks();
  const { removeFeed, syncNow, updateSettings } = useUniActions();
  const [editing, setEditing] = useState<UniSource | null>(null);

  if (feeds.isPending || settings.isPending) return <StateView title="Uni wird geladen" type="loading" />;
  if (!feeds.data || !settings.data) {
    const error = feeds.error ?? settings.error;
    return <StateView actionLabel="Erneut versuchen" message={error?.message} onAction={() => void Promise.all([feeds.refetch(), settings.refetch()])} title="Uni konnte nicht geladen werden" type="error" />;
  }

  const failedQuery = [feeds, settings].find((query) => query.isError);
  const saved = feeds.data;
  const hasIlias = saved.some((feed) => feed.source === "ILIAS");
  const open = groupLinks(links.data ?? []).open.length;
  const now = new Date();
  const confirmRemove = (source: UniSource) =>
    showAlert(`${uniSourceName(source)} Link entfernen?`, "Termine und Todos bleiben, aber sie werden nicht mehr aktualisiert.", [
      { style: "cancel", text: "Abbrechen" },
      { onPress: () => removeFeed.mutate(source, { onSuccess: () => setEditing(null) }), style: "destructive", text: "Entfernen" }
    ]);

  if (saved.length === 0) {
    return (
      <Screen>
        <ScreenHeader onBack={navigation.goBack} subtitle="Einrichten" title="Uni" />
        <UniSetupIntro />
        {SOURCES.map((source, index) => (
          <UniFeedForm key={source} source={source} step={index + 1} />
        ))}
        <Text className="px-1" tone="muted" variant="bodyS">
          Die Links funktionieren wie Passwörter. Sie liegen nur auf deinem Server und werden nie ganz angezeigt.
        </Text>
      </Screen>
    );
  }

  const formSources = SOURCES.filter((source) => editing === source || !saved.some((feed) => feed.source === source));

  return (
    <Screen onRefresh={() => Promise.all([feeds.refetch(), settings.refetch(), links.refetch()])}>
      <ScreenHeader onBack={navigation.goBack} subtitle="Kalender, Fächer und Erinnerungen" title="Uni" />
      {failedQuery ? <StaleNotice query={failedQuery} /> : null}

      {saved.map((feed) => (
        <UniFailingNotice feed={feed} key={feed.source} now={now} />
      ))}

      <View>
        <SectionTitle>Kalender Links</SectionTitle>
        <ListGroup>
          {saved.map((feed) => (
            <UniFeedRow feed={feed} key={feed.source} now={now} onChange={() => setEditing(feed.source)} />
          ))}
        </ListGroup>
        <View className="mt-3">
          <Button block loading={syncNow.isPending} onPress={() => syncNow.mutate()} variant="secondary">
            Jetzt synchronisieren
          </Button>
        </View>
      </View>

      {formSources.map((source) => (
        <View className="gap-2" key={source}>
          <UniFeedForm onCancel={editing === source ? () => setEditing(null) : undefined} onDone={() => setEditing(null)} source={source} />
          {editing === source ? (
            <Button onPress={() => confirmRemove(source)} variant="danger-text">
              {`${uniSourceName(source)} Link entfernen`}
            </Button>
          ) : null}
        </View>
      ))}

      {hasIlias ? (
        <View>
          <SectionTitle>Fächer</SectionTitle>
          <ListGroup>
            <ListRow
              chevron
              onPress={() => navigation.navigate("UniAssign")}
              right={
                open > 0 ? (
                  <View className="rounded-full bg-accent-soft px-2.5 py-1">
                    <Text tone="accent" variant="caption">{`${open} offen`}</Text>
                  </View>
                ) : undefined
              }
              title="ILIAS zuordnen"
            />
            <ListRow
              right={<Switch accessibilityLabel="Fächer automatisch zuordnen" onChange={(autoAssign) => updateSettings.mutate({ autoAssign })} value={settings.data.autoAssign} />}
              subtitle="Nur wenn Name oder Vorlesungszeit passt"
              title="Fächer automatisch zuordnen"
            />
          </ListGroup>
        </View>
      ) : null}

      {hasIlias ? (
        <View>
          <SectionTitle>Abgaben</SectionTitle>
          <Card>
            <Text variant="h6">Erinnern</Text>
            <ChipRow>
              {REMINDER_OPTIONS.map((option) => (
                <Chip active={settings.data.reminder === option.value} key={option.value} label={option.label} onPress={() => updateSettings.mutate({ reminder: option.value })} />
              ))}
            </ChipRow>
            <Text tone="muted" variant="bodyS">
              {REMINDER_OPTIONS.find((option) => option.value === settings.data.reminder)?.hint}
            </Text>
          </Card>
        </View>
      ) : null}

      <View>
        <SectionTitle>Benachrichtigungen</SectionTitle>
        <ListGroup>
          <ListRow
            right={<Switch accessibilityLabel="Neue Abgabe gefunden" onChange={(pushNewDeadline) => updateSettings.mutate({ pushNewDeadline })} value={settings.data.pushNewDeadline} />}
            subtitle={'"Neue Abgabe: Blatt 6, KTA, So 23:59"'}
            title="Neue Abgabe gefunden"
          />
          <ListRow
            right={<Switch accessibilityLabel="Sync klappt nicht" onChange={(pushSyncProblem) => updateSettings.mutate({ pushSyncProblem })} value={settings.data.pushSyncProblem} />}
            subtitle="Einmal, wenn ein Link länger als einen Tag hakt"
            title="Sync klappt nicht"
          />
        </ListGroup>
      </View>
    </Screen>
  );
}
