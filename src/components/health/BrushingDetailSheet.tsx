import { useState } from "react";
import { View } from "react-native";
import { BrushingSession } from "../../types";
import { brushingSlot, formatDuration, modeName, pressureSplit } from "../../utils/brushing";
import { formatClock, parseIsoDate } from "../../utils/todoDates";
import { BottomSheet } from "../ui/BottomSheet";
import { Trash2 } from "../ui/icons";
import { IconButton } from "../ui/IconButton";
import { Text } from "../ui/Text";
import { BrushingBar, PRESSURE_FILL } from "./BrushingBar";
import { formatNewton } from "./brushingText";

type BrushingDetailSheetProps = {
  goalSec: number;
  onClose: () => void;
  onDelete: (session: BrushingSession) => void;
  /** Null closes the sheet. */
  session: BrushingSession | null;
};

function PressureStat({ fill, label, seconds }: { fill: string; label: string; seconds: number }) {
  return (
    <View className="min-w-0 flex-1">
      <View className="flex-row items-center gap-1.5">
        <View className={`size-2.5 rounded-[3px] ${fill}`} />
        <Text numberOfLines={1} tone="muted" variant="caption">
          {label}
        </Text>
      </View>
      <Text tabular variant="h6">
        {formatDuration(seconds)}
      </Text>
    </View>
  );
}

function detailRows(session: BrushingSession) {
  const mode = modeName(session.mode);
  return [
    mode ? { label: "Modus", value: mode } : null,
    session.avgPressureMn ? { label: "Druck im Schnitt", value: formatNewton(session.avgPressureMn) } : null,
    session.maxPressureMn ? { label: "Höchster Druck", value: formatNewton(session.maxPressureMn) } : null,
    session.batteryEnd === null ? null : { label: "Akku danach", value: `${session.batteryEnd} %` }
  ].filter((row): row is { label: string; value: string } => row !== null);
}

function Details({ goalSec, onDelete, session }: { goalSec: number; onDelete: () => void; session: BrushingSession }) {
  const split = pressureSplit(session);
  const short = goalSec - session.durationSec;
  const date = parseIsoDate(session.day)?.toLocaleDateString("de-DE", { day: "numeric", month: "long", weekday: "long" }) ?? session.day;

  return (
    <View className="gap-4 px-5 pb-6">
      <View className="flex-row items-center gap-2">
        <View className="min-w-0 flex-1">
          <Text accessibilityRole="header" variant="h3">{`${brushingSlot(session.startedAt)}, ${formatClock(session.startedAt)} Uhr`}</Text>
          <Text tone="muted" variant="bodyS">
            {date}
          </Text>
        </View>
        <IconButton accessibilityLabel="Löschen" icon={Trash2} onPress={onDelete} />
      </View>
      <View>
        <Text tabular variant="h1">
          {formatDuration(session.durationSec)}
        </Text>
        <Text tone={short > 0 ? "warning" : "soft"} variant="h6">
          {short > 0 ? `${short} s unter deinem Ziel von ${formatDuration(goalSec)}` : `Ziel von ${formatDuration(goalSec)} erreicht`}
        </Text>
      </View>
      <BrushingBar goalSec={goalSec} large session={session} />
      {split ? (
        <View className="flex-row gap-3">
          <PressureStat fill={PRESSURE_FILL.low} label="Zu wenig" seconds={split.low} />
          <PressureStat fill={PRESSURE_FILL.good} label="Druck gut" seconds={split.good} />
          <PressureStat fill={PRESSURE_FILL.high} label="Zu viel" seconds={split.high} />
        </View>
      ) : (
        <Text tone="muted" variant="bodyS">
          Von Hand eingetragen, ohne Druckwerte.
        </Text>
      )}
      <View className="border-t border-line">
        {detailRows(session).map((row) => (
          <View className="min-h-[44px] flex-row items-center justify-between gap-3 border-b border-line" key={row.label}>
            <Text tone="soft" variant="bodyS">
              {row.label}
            </Text>
            <Text tabular variant="labelS">
              {row.value}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** One brushing with everything the brush said about it, and deleting it. */
export function BrushingDetailSheet({ goalSec, onClose, onDelete, session }: BrushingDetailSheetProps) {
  // The last brushing stays drawn while the sheet slides out.
  const [shown, setShown] = useState(session);
  if (session && session !== shown) setShown(session);

  return (
    <BottomSheet onClose={onClose} visible={session !== null}>
      {shown ? <Details goalSec={goalSec} onDelete={() => onDelete(shown)} session={shown} /> : null}
    </BottomSheet>
  );
}
