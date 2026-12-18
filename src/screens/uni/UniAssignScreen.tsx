import { View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { UniAssignedRow } from "../../components/uni/UniAssignedRow";
import { UniOpenLinkCard } from "../../components/uni/UniOpenLinkCard";
import { FileText } from "../../components/ui/icons";
import { ListGroup, ListRow } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { Switch } from "../../components/ui/Switch";
import { Text } from "../../components/ui/Text";
import { useUniActions } from "../../hooks/useUniActions";
import { useUniCourses, useUniLinks, useUniSettings } from "../../hooks/useUni";
import { UniCourse } from "../../types";
import { iliasUrl, groupLinks, LinkGroup, LinkSection } from "../../utils/uni";
import { openInAppBrowser } from "../../utils/news";

const SECTION_TITLES: { reopen: string; section: Exclude<LinkSection, "open">; title: string }[] = [
  { reopen: "Ändern", section: "byUser", title: "Von dir zugeordnet" },
  { reopen: "Ändern", section: "auto", title: "Automatisch zugeordnet" },
  { reopen: "Zurückholen", section: "ignored", title: "Ignoriert" }
];

function SectionTitle({ children }: { children: string }) {
  return (
    <Text className="px-1 pb-2" tone="muted" variant="labelS">
      {children}
    </Text>
  );
}

const openInIlias = (group: LinkGroup) => void openInAppBrowser(iliasUrl(group.objectKeys[0]));

/**
 * Assign screen: every ILIAS object of the last weeks gets a course (or is ignored). Open objects first with the
 * suggestion preselected, then what the user chose, what was assigned on its own and what is ignored.
 */
export function UniAssignScreen({ navigation }: { navigation: { goBack(): void } }) {
  const links = useUniLinks();
  const courses = useUniCourses();
  const settings = useUniSettings();
  const { assigningKeys, assignLinks, updateSettings } = useUniActions();

  if (links.isPending || courses.isPending || settings.isPending) return <StateView title="ILIAS wird geladen" type="loading" />;
  if (!links.data || !courses.data || !settings.data) {
    const error = links.error ?? courses.error ?? settings.error;
    return <StateView actionLabel="Erneut versuchen" message={error?.message} onAction={() => void Promise.all([links.refetch(), courses.refetch(), settings.refetch()])} title="ILIAS konnte nicht geladen werden" type="error" />;
  }

  const failedQuery = [links, courses, settings].find((query) => query.isError);
  const active = courses.data.filter((course) => !course.archived);
  const byId = new Map<string, UniCourse>(courses.data.map((course) => [course.id, course]));
  const groups = groupLinks(links.data);
  const assigned = groups.auto.length + groups.byUser.length;
  const summary = groups.open.length ? `${groups.open.length} offen, ${assigned} zugeordnet` : "Alles zugeordnet";
  const assign = (group: LinkGroup, courseId: string | null, ignored: boolean) => assignLinks.mutate({ courseId, ignored, objectKeys: group.objectKeys });
  const reopen = (group: LinkGroup) => assign(group, null, false);

  if (links.data.length === 0) {
    return (
      <Screen>
        <ScreenHeader onBack={navigation.goBack} title="ILIAS zuordnen" />
        <StateView icon={FileText} message="Sobald dein ILIAS Kalender Einträge der letzten Wochen hat, erscheinen sie hier." title="Noch nichts aus ILIAS" />
      </Screen>
    );
  }

  return (
    <Screen onRefresh={() => Promise.all([links.refetch(), courses.refetch()])}>
      <ScreenHeader onBack={navigation.goBack} subtitle={summary} title="ILIAS zuordnen" />
      {failedQuery ? <StaleNotice query={failedQuery} /> : null}
      <Text className="px-1" tone="soft" variant="bodyS">
        Alles aus deinem ILIAS Kalender der letzten Wochen. Ein Fach kann mehrere ILIAS Kurse und Übungen haben. Abgaben sind schon Todos, das Fach wird nachgetragen.
      </Text>

      {groups.open.length > 0 ? (
        <View className="gap-2">
          <SectionTitle>Offen</SectionTitle>
          {groups.open.map((group) => (
            <UniOpenLinkCard courses={active} group={group} key={group.key} onAssign={assign} onOpen={openInIlias} saving={group.objectKeys.some((objectKey) => assigningKeys.has(objectKey))} />
          ))}
        </View>
      ) : null}

      {SECTION_TITLES.map(({ reopen: reopenLabel, section, title }) =>
        groups[section].length > 0 ? (
          <View key={section}>
            <SectionTitle>{title}</SectionTitle>
            <ListGroup>
              {groups[section].map((group) => (
                <UniAssignedRow course={group.courseId ? byId.get(group.courseId) : undefined} group={group} key={group.key} onReopen={reopen} reopenLabel={reopenLabel} />
              ))}
            </ListGroup>
          </View>
        ) : null
      )}

      <ListGroup>
        <ListRow
          right={<Switch accessibilityLabel="Fächer automatisch zuordnen" onChange={(autoAssign) => updateSettings.mutate({ autoAssign })} value={settings.data.autoAssign} />}
          subtitle={
            settings.data.autoAssign
              ? "Sichere Vorschläge (Name oder Vorlesungszeit passt) werden direkt übernommen. Geratene warten immer auf dich."
              : "Aus. Jeder Vorschlag wartet, bis du ihn bestätigst."
          }
          title="Fächer automatisch zuordnen"
        />
      </ListGroup>
    </Screen>
  );
}
