import { useState } from "react";
import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Todo } from "../../types";
import { ChevronDown, ChevronUp } from "../ui/icons";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { Switch } from "../ui/Switch";
import { Text } from "../ui/Text";
import { UniDeadlineRow } from "./UniDeadlineRow";

type UniCourseDeadlinesProps = {
  done: Todo[];
  noDeadlines: boolean;
  now: Date;
  onNoDeadlines: (value: boolean) => void;
  onOpen: (todo: Todo) => void;
  onToggle: (todo: Todo) => void;
  open: Todo[];
  /** The course has no submission from ILIAS, so "Hat keine Abgaben" is a real choice. */
  noneFromIlias: boolean;
};

/** The submissions of one course: the open ones, the finished ones behind a row, and the "Hat keine Abgaben" switch. */
export function UniCourseDeadlines({ done, noDeadlines, noneFromIlias, now, onNoDeadlines, onOpen, onToggle, open }: UniCourseDeadlinesProps) {
  const tokens = useTokens();
  const [showDone, setShowDone] = useState(false);
  const Chevron = showDone ? ChevronUp : ChevronDown;
  const rows = showDone ? [...open, ...done] : open;

  return (
    <View className="gap-2">
      <Text className="px-1" tone="muted" variant="labelS">
        {open.length ? `Abgaben, ${open.length} offen` : "Abgaben"}
      </Text>
      <ListGroup>
        {rows.map((todo) => (
          <UniDeadlineRow key={todo.id} now={now} onOpen={onOpen} onToggle={onToggle} todo={todo} />
        ))}
        {done.length ? (
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: showDone }} className="min-h-12 flex-row items-center px-4 active:opacity-70" onPress={() => setShowDone((current) => !current)}>
            <Text className="flex-1" tone="muted" variant="bodyS">
              {showDone ? "Erledigte ausblenden" : `${done.length} erledigt`}
            </Text>
            <Chevron color={tokens.inkMuted} size={18} />
          </Pressable>
        ) : null}
        {open.length === 0 && done.length === 0 ? <ListRow subtitle="Aus ILIAS kommen sie von selbst, eigene legst du unten an." title="Noch keine Abgaben" /> : null}
        {noneFromIlias || noDeadlines ? (
          <ListRow right={<Switch accessibilityLabel="Hat keine Abgaben" onChange={onNoDeadlines} value={noDeadlines} />} subtitle="Blendet den Hinweis in der Fächerliste aus" title="Hat keine Abgaben" />
        ) : null}
      </ListGroup>
    </View>
  );
}
