import { useState } from "react";
import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { CheckKind, CheckOptions, ServiceExpect } from "../../types";
import { Chip, ChipRow } from "../ui/Chip";
import { ChevronDown } from "../ui/icons";
import { Switch } from "../ui/Switch";
import { Text } from "../ui/Text";
import {
  advancedSummary,
  CERT_WARN_CHOICES,
  EXPECT_CHOICES,
  hasTimeout,
  RESTART_WARN_CHOICES,
  TIMEOUT_CHOICES
} from "./backendForm";

type BackendAdvancedProps = {
  expect: ServiceExpect;
  kind: CheckKind;
  onExpectChange: (expect: ServiceExpect) => void;
  onOptionsChange: (options: CheckOptions) => void;
  onTimeoutChange: (timeoutMs: number) => void;
  options: CheckOptions;
  timeoutMs: number;
};

function Choices<T extends number | string>({ choices, label, onPick, picked, text }: { choices: T[]; label: string; onPick: (value: T) => void; picked: T; text: (value: T) => string }) {
  return (
    <View className="gap-2">
      <Text tone="soft" variant="labelS">
        {label}
      </Text>
      <ChipRow>
        {choices.map((choice) => (
          <Chip active={picked === choice} key={choice} label={text(choice)} onPress={() => onPick(choice)} />
        ))}
      </ChipRow>
    </View>
  );
}

function SwitchRow({ label, onChange, value }: { label: string; onChange: (value: boolean) => void; value: boolean }) {
  return (
    <View className="min-h-11 flex-row items-center gap-3">
      <Text className="flex-1" variant="labelS">
        {label}
      </Text>
      <Switch accessibilityLabel={label} onChange={onChange} value={value} />
    </View>
  );
}

/** The "Erweitert" fold of the form. Every kind shows only the settings it reads. */
export function BackendAdvanced({ expect, kind, onExpectChange, onOptionsChange, onTimeoutChange, options, timeoutMs }: BackendAdvancedProps) {
  const tokens = useTokens();
  const [open, setOpen] = useState(false);
  const change = (patch: CheckOptions) => onOptionsChange({ ...options, ...patch });

  return (
    <View className="rounded-md bg-paper">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        className="min-h-14 flex-row items-center gap-3 px-3.5 py-2.5 active:opacity-70"
        onPress={() => setOpen((current) => !current)}
      >
        <View className="min-w-0 flex-1">
          <Text variant="labelS">Erweitert</Text>
          <Text tone="muted" variant="caption">
            {advancedSummary(kind, options, expect, timeoutMs)}
          </Text>
        </View>
        <View style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}>
          <ChevronDown color={tokens.inkMuted} size={18} />
        </View>
      </Pressable>
      {open ? (
        <View className="gap-4 px-3.5 pb-4">
          {kind === "http" ? (
            <>
              <Choices choices={EXPECT_CHOICES.map((choice) => choice.id)} label="Gilt als online bei" onPick={onExpectChange} picked={expect} text={(id) => EXPECT_CHOICES.find((choice) => choice.id === id)?.label ?? id} />
              <Choices
                choices={CERT_WARN_CHOICES}
                label="Zertifikat warnen"
                onPick={(certWarnDays) => change({ certWarnDays })}
                picked={options.certWarnDays ?? 0}
                text={(days) => (days === 0 ? "Aus" : `${days} Tage`)}
              />
              <SwitchRow label="Weiterleitungen folgen" onChange={(followRedirects) => change({ followRedirects })} value={options.followRedirects ?? false} />
            </>
          ) : null}
          {kind === "minecraft" ? <SwitchRow label="Spielerzahl mitschreiben" onChange={(trackPlayers) => change({ trackPlayers })} value={options.trackPlayers ?? true} /> : null}
          {kind === "systemd" || kind === "docker" ? (
            <Choices
              choices={RESTART_WARN_CHOICES}
              label="Warnen bei Neustarts pro Stunde"
              onPick={(restartWarnPerHour) => change({ restartWarnPerHour })}
              picked={options.restartWarnPerHour ?? 0}
              text={(count) => `mehr als ${count}`}
            />
          ) : null}
          {hasTimeout(kind) ? <Choices choices={TIMEOUT_CHOICES} label="Timeout" onPick={onTimeoutChange} picked={timeoutMs} text={(ms) => `${ms / 1000} s`} /> : null}
        </View>
      ) : null}
    </View>
  );
}
