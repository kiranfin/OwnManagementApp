import { ReactNode, useState } from "react";
import { View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Checkbox, TodoCheck } from "../../components/ui/Checkbox";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { Field } from "../../components/ui/Field";
import { Bell, Cloud, Plus, Search, Trash2 } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ListGroup, ListRow } from "../../components/ui/ListGroup";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SearchField } from "../../components/ui/SearchField";
import { Segmented } from "../../components/ui/Segmented";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StateView } from "../../components/ui/StateView";
import { StatusPill } from "../../components/ui/StatusPill";
import { Switch } from "../../components/ui/Switch";
import { Tag, TagTone } from "../../components/ui/Tag";
import { Text } from "../../components/ui/Text";
import { useThemeStore } from "../../store/theme.store";
import { useTokens } from "../../theme/useTokens";

const textVariants = ["numeral", "h1", "h2", "h3", "h4", "h5", "h6", "bodyL", "body", "bodyS", "caption", "label", "labelS"] as const;
const tagTones: TagTone[] = ["accent", "blue", "green", "amber", "red", "plum", "teal", "stone"];

function Block({ children, title }: { children: ReactNode; title: string }) {
  return (
    <View className="gap-2">
      <Text className="px-1" variant="h5">
        {title}
      </Text>
      {children}
    </View>
  );
}

/** Dev only: every kit component in the current mode and accent, to compare with the Design System artifact. */
export function UiKitScreen({ navigation }: { navigation: { goBack(): void } }) {
  const tokens = useTokens();
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);
  const [segment, setSegment] = useState<"a" | "b">("a");
  const [chip, setChip] = useState(true);
  const [on, setOn] = useState(true);
  const [checked, setChecked] = useState(true);
  const [search, setSearch] = useState("");

  return (
    <Screen>
      <ScreenHeader onBack={() => navigation.goBack()} subtitle="Nur Dev" title="UI Kit" />

      <Segmented
        onChange={setMode}
        options={[
          { label: "Hell", value: "light" },
          { label: "Dunkel", value: "dark" }
        ]}
        value={mode}
      />

      <Block title="Text">
        <Card>
          {textVariants.map((variant) => (
            <Text key={variant} numberOfLines={1} variant={variant}>
              {variant === "numeral" ? "5" : `${variant} Wäsche aufhängen`}
            </Text>
          ))}
        </Card>
      </Block>

      <Block title="Buttons">
        <Card>
          <Button onPress={() => undefined}>Primär</Button>
          <Button onPress={() => undefined} variant="secondary">Sekundär</Button>
          <Button onPress={() => undefined} variant="outline">Outline</Button>
          <Button onPress={() => undefined} variant="ghost">Ghost</Button>
          <Button onPress={() => undefined} variant="danger-text">Danger Text</Button>
          <Button onPress={() => undefined} variant="danger">Löschen</Button>
          <Button loading onPress={() => undefined}>Lädt</Button>
          <Button disabled onPress={() => undefined}>Deaktiviert</Button>
          <Button icon={Plus} onPress={() => undefined} size="sm">Klein</Button>
        </Card>
        <View className="flex-row gap-2">
          <IconButton accessibilityLabel="Suchen" icon={Search} />
          <IconButton accessibilityLabel="Glocke" active icon={Bell} />
          <IconButton accessibilityLabel="Löschen" icon={Trash2} tone="sunken" />
        </View>
      </Block>

      <Block title="Chips, Pills, Tags">
        <Card>
          <ChipRow>
            <Chip active={chip} count={3} label="Alle" onPress={() => setChip(!chip)} />
            <Chip icon={Cloud} label="Wetter" />
            <Chip dotColor={tokens.danger} label="Mohn" />
          </ChipRow>
          <View className="flex-row flex-wrap gap-2">
            <StatusPill label="Heute" tone="accent" />
            <StatusPill label="1 Tag drüber" tone="danger" />
            <StatusPill label="Bald" />
            <StatusPill label="Erledigt" tone="success" />
            <StatusPill label="Fällig" tone="warning" />
          </View>
          <View className="flex-row flex-wrap gap-2">
            {tagTones.map((tone) => (
              <Tag key={tone} label={tone} tone={tone} />
            ))}
          </View>
        </Card>
      </Block>

      <Block title="Segmented, Switch, Checkbox">
        <Card>
          <Segmented
            onChange={setSegment}
            options={[
              { label: "Kalender", value: "a" },
              { label: "Liste", value: "b" }
            ]}
            value={segment}
          />
          <View className="flex-row items-center gap-3">
            <Switch accessibilityLabel="Beispiel" onChange={setOn} value={on} />
            <Checkbox accessibilityLabel="Beispiel" checked={checked} onChange={setChecked} />
            <TodoCheck accessibilityLabel="Offen" done={false} onPress={() => undefined} />
            <TodoCheck accessibilityLabel="Überfällig" done={false} onPress={() => undefined} overdue />
            <TodoCheck accessibilityLabel="Erledigt" done onPress={() => undefined} />
          </View>
        </Card>
      </Block>

      <Block title="Listen">
        <ListGroup>
          <ListRow chevron icon={Bell} iconTone="amber" subtitle="Untertitel" title="Zeile mit Chevron" />
          <ListRow icon={Cloud} right={<Switch accessibilityLabel="Beispiel" onChange={setOn} value={on} />} title="Zeile mit Switch" />
          <ListRow destructive icon={Trash2} title="Löschen" />
        </ListGroup>
      </Block>

      <Block title="Felder">
        <Card>
          <Field label="Titel" placeholder="Wäsche aufhängen" />
          <Field error="Bitte gib einen Titel ein." label="Mit Fehler" />
          <Field label="Notiz" multiline placeholder="Mehrzeilig" />
          <SearchField onChangeText={setSearch} value={search} />
          <ProgressBar label="Fortschritt" value={0.42} valueLabel="42 %" />
        </Card>
      </Block>

      <Block title="Zustände">
        <SkeletonRows count={2} />
        <StateView actionLabel="Eintrag anlegen" icon={Bell} message="Hier erscheinen deine Einträge." onAction={() => undefined} title="Noch nichts da" />
      </Block>
    </Screen>
  );
}
