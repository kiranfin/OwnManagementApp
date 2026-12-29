import { View } from "react-native";
import type { FoundBrush } from "../../../modules/toothbrush";
import { BrushSearch } from "../../hooks/useBrush";
import { decodeBrushRecord, brushProtocol, isSupportedProtocol } from "../../utils/brushRecord";
import { formatDuration } from "../../utils/brushing";
import { relativeDayLabel, todayDay } from "../../utils/nutritionDay";
import { formatClock } from "../../utils/todoDates";
import { Button } from "../ui/Button";
import { IconTile } from "../ui/ListGroup";
import { LoadingIndicator } from "../ui/LoadingIndicator";
import { NoticePanel } from "../ui/NoticePanel";
import { Text } from "../ui/Text";
import { ToothIcon } from "../ui/ToothIcon";

type BrushConnectCardProps = { onCancel: () => void; onConnect: () => void; onSearch: () => void; search: BrushSearch };

export const UNSUPPORTED_BRUSH_TEXT = "Diese Bürste kann die App noch nicht auslesen. Du kannst Putzen weiter von Hand nachtragen.";

function Head({ subtitle, title }: { subtitle: string; title: string }) {
  return (
    <View className="flex-row items-center gap-3">
      <IconTile icon={ToothIcon} size={36} tone="teal" />
      <View className="min-w-0 flex-1">
        <Text variant="h6">{title}</Text>
        <Text tone="muted" variant="bodyS">
          {subtitle}
        </Text>
      </View>
    </View>
  );
}

/** When and how long the brush says the last brushing was. Nothing for an empty or unreadable record. */
function LatestOnBrush({ brush }: { brush: FoundBrush }) {
  const decoded = brush.latest ? decodeBrushRecord(brush.latest) : null;
  if (decoded?.status !== "session") return null;
  const { durationSec, startedAt } = decoded.input;
  const day = relativeDayLabel(todayDay(new Date(startedAt)), todayDay());

  return (
    <View className="rounded-sm bg-tag-teal px-3.5 py-3">
      <Text className="text-tag-teal-text" variant="caption">
        Letztes Putzen auf der Bürste
      </Text>
      <Text className="text-tag-teal-text" tabular variant="h6">{`${day} ${formatClock(startedAt)}, ${formatDuration(durationSec)} Min`}</Text>
    </View>
  );
}

function Found({ brush, onCancel, onConnect }: { brush: FoundBrush; onCancel: () => void; onConnect: () => void }) {
  const battery = brush.battery === null ? "" : `, Akku ${brush.battery} %`;

  return (
    <View className="gap-4 rounded-md border border-line bg-surface p-4">
      <Head subtitle={`Ganz in der Nähe${battery}`} title={`${brush.name} gefunden`} />
      {isSupportedProtocol(brushProtocol(brush.info)) ? <LatestOnBrush brush={brush} /> : <NoticePanel icon={ToothIcon} message={UNSUPPORTED_BRUSH_TEXT} title="Noch nicht unterstützt" />}
      <Button block onPress={onConnect}>
        Verbinden
      </Button>
      <Button block onPress={onCancel} variant="ghost">
        Abbrechen
      </Button>
    </View>
  );
}

function Searching({ onCancel }: { onCancel: () => void }) {
  return (
    <View className="items-center gap-4 rounded-md border border-line bg-surface px-5 pb-5 pt-7">
      <LoadingIndicator />
      <View className="gap-1">
        <Text className="text-center" variant="h6">
          Schalte die Bürste kurz ein
        </Text>
        <Text className="text-center" tone="soft" variant="bodyS">
          Leg das Handy daneben, die Suche dauert ein paar Sekunden.
        </Text>
      </View>
      <Text className="text-center" tone="muted" variant="bodyS">
        Wird sie nicht gefunden, schließ die Oral-B App. Vielleicht hält sie die Verbindung gerade.
      </Text>
      <Button onPress={onCancel} variant="ghost">
        Abbrechen
      </Button>
    </View>
  );
}

/** The way to a connected toothbrush: invite, search and what was found. Board "Bürste und Ziel". */
export function BrushConnectCard({ onCancel, onConnect, onSearch, search }: BrushConnectCardProps) {
  if (search.phase === "searching") return <Searching onCancel={onCancel} />;
  if (search.phase === "found") return <Found brush={search.brush} onCancel={onCancel} onConnect={onConnect} />;
  const missed = search.phase === "notFound";

  return (
    <View className="gap-4 rounded-md border border-line bg-surface p-4">
      <Head subtitle={missed ? "Keine Bürste gefunden" : "Oral-B iO mit Bluetooth"} title="Zahnbürste verbinden" />
      <Text tone="soft" variant="bodyS">
        {missed
          ? "Schalte die Bürste kurz ein, leg das Handy daneben und schließ die Oral-B App, falls sie offen ist."
          : "Nach dem Putzen holt die App von der Bürste, wann, wie lange und mit welchem Druck du geputzt hast. An der Bürste wird nichts verstellt, und die Oral-B App kannst du weiter benutzen."}
      </Text>
      <Button block onPress={onSearch}>
        {missed ? "Noch einmal suchen" : "Bürste suchen"}
      </Button>
    </View>
  );
}
