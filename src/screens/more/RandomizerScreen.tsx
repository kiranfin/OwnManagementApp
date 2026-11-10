import { useMemo, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import { ArrowLeft, Coins, Dices, RotateCcw, Sparkles } from "../../components/ui/icons";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { Muted } from "../../components/ui/Typography";
import { useThemeColors } from "../../store/theme.store";

type RandomizerMode = "coin" | "choices";

const defaultChoices = "Pizza\nSushi\nBurger\nPasta";

function parseChoices(value: string) {
  return value
    .split(/[\n,;]+/)
    .map((choice) => choice.trim())
    .filter(Boolean);
}

export function RandomizerScreen({ navigation }: { navigation?: any }) {
  const colors = useThemeColors();
  const [mode, setMode] = useState<RandomizerMode>("coin");
  const [choicesText, setChoicesText] = useState(defaultChoices);
  const [result, setResult] = useState<string | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const spin = useRef(new Animated.Value(0)).current;
  const reveal = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  const choices = useMemo(() => parseChoices(choicesText), [choicesText]);
  const canRoll = mode === "coin" || choices.length > 1;
  const modeAccent = mode === "coin" ? "#F59E0B" : "#8B5CF6";

  const animatedResultStyle = {
    opacity: reveal,
    transform: [
      {
        rotateY: spin.interpolate({
          inputRange: [0, 1],
          outputRange: ["0deg", mode === "coin" ? "1080deg" : "720deg"]
        })
      },
      {
        rotateZ: spin.interpolate({
          inputRange: [0, 1],
          outputRange: mode === "coin" ? ["-4deg", "4deg"] : ["-10deg", "0deg"]
        })
      },
      {
        scale: Animated.multiply(
          pulse,
          spin.interpolate({
            inputRange: [0, 0.62, 1],
            outputRange: [0.96, 1.1, 1]
          })
        )
      }
    ]
  };

  const roll = () => {
    if (!canRoll || isRolling) return;

    const nextResult = mode === "coin" ? (Math.random() > 0.5 ? "Kopf" : "Zahl") : choices[Math.floor(Math.random() * choices.length)];

    setResult(nextResult);
    setIsRolling(true);
    spin.setValue(0);
    reveal.setValue(0.2);
    pulse.setValue(1);

    Animated.sequence([
      Animated.parallel([
        Animated.timing(spin, {
          duration: mode === "coin" ? 1150 : 950,
          easing: Easing.out(Easing.cubic),
          toValue: 1,
          useNativeDriver: true
        }),
        Animated.timing(reveal, {
          duration: 260,
          easing: Easing.out(Easing.quad),
          toValue: 1,
          useNativeDriver: true
        })
      ]),
      Animated.sequence([
        Animated.spring(pulse, {
          friction: 4,
          tension: 140,
          toValue: 1.08,
          useNativeDriver: true
        }),
        Animated.spring(pulse, {
          friction: 5,
          tension: 120,
          toValue: 1,
          useNativeDriver: true
        })
      ])
    ]).start(() => setIsRolling(false));
  };

  const reset = () => {
    if (isRolling) return;
    setResult(null);
    spin.setValue(0);
    reveal.setValue(0);
    pulse.setValue(1);
  };

  return (
    <Screen>
      <View style={styles.titleRow}>
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation?.goBack()}
          style={[styles.backButton, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <ArrowLeft color={colors.text} size={18} />
        </Pressable>
        <View style={[styles.titleIcon, { backgroundColor: colors.primary }]}>
          <Dices color="#FFFFFF" size={18} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>Randomizer</Text>
      </View>

      <View style={[styles.segmented, { backgroundColor: colors.input }]}>
        <ModeButton active={mode === "coin"} color="#F59E0B" icon={<Coins color={mode === "coin" ? "#FFFFFF" : "#F59E0B"} size={18} />} label="Münze" onPress={() => setMode("coin")} />
        <ModeButton active={mode === "choices"} color="#8B5CF6" icon={<Dices color={mode === "choices" ? "#FFFFFF" : "#8B5CF6"} size={18} />} label="Auswahl" onPress={() => setMode("choices")} />
      </View>

      {mode === "choices" && (
        <Card>
          <Field label="Auswahlmöglichkeiten" multiline onChangeText={setChoicesText} placeholder="Optionen eintragen" value={choicesText} />
          <Muted>{choices.length} Optionen erkannt</Muted>
        </Card>
      )}

      <Card style={styles.resultCard}>
        <View style={[styles.resultGlow, { backgroundColor: `${modeAccent}18` }]} />
        <Animated.View style={[styles.resultOrb, { backgroundColor: modeAccent }, animatedResultStyle]}>
          {mode === "coin" ? <Coins color="#FFFFFF" size={44} /> : <Sparkles color="#FFFFFF" size={42} />}
        </Animated.View>
        <Text style={[styles.resultEyebrow, { color: colors.muted }]}>{result ? "Ergebnis" : mode === "coin" ? "Kopf oder Zahl" : "Bereit"}</Text>
        <Text numberOfLines={2} adjustsFontSizeToFit style={[styles.resultText, { color: colors.text }]}>
          {result ?? (mode === "coin" ? "Münze werfen" : "Auswahl starten")}
        </Text>
      </Card>

      {!canRoll && <Muted>Mindestens zwei Optionen eintragen.</Muted>}

      <View style={styles.actionRow}>
        <PrimaryButton disabled={!canRoll} loading={isRolling} onPress={roll} style={styles.rollButton}>
          {mode === "coin" ? "Münze werfen" : "Auslosen"}
        </PrimaryButton>
        <Pressable accessibilityRole="button" disabled={!result || isRolling} onPress={reset} style={({ pressed }) => [styles.resetButton, { backgroundColor: colors.input }, (pressed || !result || isRolling) && styles.resetButtonMuted]}>
          <RotateCcw color={colors.primary} size={20} />
        </Pressable>
      </View>
    </Screen>
  );
}

function ModeButton({ active, color, icon, label, onPress }: { active: boolean; color: string; icon: React.ReactNode; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.modeButton, active && { backgroundColor: color }]}>
      {icon}
      <Text style={[styles.modeLabel, { color: active ? "#FFFFFF" : color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  actionRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12
  },
  backButton: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  modeButton: {
    alignItems: "center",
    borderRadius: 14,
    flex: 1,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 12
  },
  modeLabel: {
    fontSize: 14,
    fontWeight: "900"
  },
  resetButton: {
    alignItems: "center",
    borderRadius: 14,
    height: 48,
    justifyContent: "center",
    width: 52
  },
  resetButtonMuted: {
    opacity: 0.55
  },
  resultCard: {
    alignItems: "center",
    minHeight: 260,
    overflow: "hidden",
    paddingVertical: 28
  },
  resultEyebrow: {
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.8,
    marginTop: 8,
    textTransform: "uppercase"
  },
  resultGlow: {
    borderRadius: 130,
    height: 260,
    position: "absolute",
    top: -72,
    width: 260
  },
  resultOrb: {
    alignItems: "center",
    borderRadius: 54,
    height: 108,
    justifyContent: "center",
    marginBottom: 14,
    shadowColor: "#0F172A",
    shadowOffset: { height: 14, width: 0 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    width: 108
  },
  resultText: {
    fontSize: 34,
    fontWeight: "900",
    lineHeight: 40,
    maxWidth: "88%",
    textAlign: "center"
  },
  rollButton: {
    flex: 1
  },
  segmented: {
    borderRadius: 18,
    flexDirection: "row",
    gap: 6,
    padding: 6
  },
  title: {
    fontSize: 30,
    fontWeight: "900"
  },
  titleIcon: {
    alignItems: "center",
    borderRadius: 12,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  titleRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    marginBottom: 4,
    paddingTop: 8
  }
});
