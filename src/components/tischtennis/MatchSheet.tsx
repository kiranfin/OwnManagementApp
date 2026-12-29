import { View } from "react-native";
import { TischtennisLocation, Todo } from "../../types";
import { openExternalApp } from "../../utils/externalApps";
import { formatClock } from "../../utils/todoDates";
import { SourceBadge } from "../todos/SourceBadge";
import { todoSheetContent } from "../todos/todoSheetLayout";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { IconButton } from "../ui/IconButton";
import { Clock, ExternalLink, Home, MapPin, Trophy, X } from "../ui/icons";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { Text } from "../ui/Text";

/** "Käsberghalle, Karl-Epple-Straße 13, 74395 Mundelsheim", without the parts the schedule does not have. */
function address(location: TischtennisLocation | undefined) {
  if (!location) return undefined;
  return [location.hall, location.street, `${location.zip} ${location.city}`.trim()].filter(Boolean).join(", ");
}

/** Read only details of a match in the calendar. It follows the schedule, so it cannot be changed or taken over. */
export function MatchSheet({ onClose, todo }: { onClose: () => void; todo: Todo }) {
  const { match, startAt } = todo;
  if (!match || !startAt) return null;

  const day = new Date(startAt).toLocaleDateString("de-DE", { day: "numeric", month: "long", weekday: "long" });

  return (
    <BottomSheet desktop="panel" onClose={onClose} ownClose>
      <BottomSheetScrollView contentContainerStyle={todoSheetContent}>
        <View className="flex-row items-center justify-between">
          <SourceBadge color={todo.color} source="tischtennis" />
          <IconButton accessibilityLabel="Schließen" icon={X} onPress={onClose} tone="sunken" />
        </View>

        <View>
          <Text tone="muted" variant="bodyS">
            {`${match.team} ${match.isHome ? "gegen" : "bei"}`}
          </Text>
          <Text variant="h3">{todo.title}</Text>
        </View>

        <ListGroup>
          <ListRow icon={Clock} subtitle={`${formatClock(startAt)} Uhr`} title={day} />
          <ListRow icon={match.isHome ? Home : MapPin} subtitle={address(match.location)} title={match.isHome ? "Heimspiel" : "Auswärtsspiel"} />
          {match.league ? <ListRow icon={Trophy} title={match.league} /> : null}
        </ListGroup>

        <Button block icon={ExternalLink} onPress={() => void openExternalApp("tischtennis")}>
          In MyTTR Tracker öffnen
        </Button>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
