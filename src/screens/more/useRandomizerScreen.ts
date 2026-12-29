import { useRef, useState } from "react";
import { Animated, Easing } from "react-native";
import { Coins, Dices } from "../../components/ui/icons";
import { useReducedMotion } from "../../hooks/useReducedMotion";

export type RandomizerMode = "coin" | "choices";

const defaultChoices = ["Pizza", "Sushi", "Burger", "Pasta"];
const MIN_CHOICES = 2;

export const modeOptions = [
  { icon: Coins, label: "Münze", value: "coin" },
  { icon: Dices, label: "Auswahl", value: "choices" }
] as const;

/** The choices, the result and the roll with its animation, the same on the phone and in the Windows app. */
export function useRandomizerScreen() {
  const reducedMotion = useReducedMotion();
  const [mode, setMode] = useState<RandomizerMode>("coin");
  const [choices, setChoices] = useState(defaultChoices);
  const [draft, setDraft] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const spin = useRef(new Animated.Value(0)).current;
  const reveal = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  const canRoll = mode === "coin" || choices.length >= MIN_CHOICES;

  const addChoice = () => {
    const value = draft.trim();
    if (!value) return;
    setChoices((current) => [...current, value]);
    setDraft("");
  };

  const removeChoice = (index: number) => setChoices((current) => current.filter((_, position) => position !== index));

  const roll = () => {
    if (!canRoll || isRolling) return;

    setResult(mode === "coin" ? (Math.random() > 0.5 ? "Kopf" : "Zahl") : choices[Math.floor(Math.random() * choices.length)]);

    if (reducedMotion) {
      spin.setValue(1);
      reveal.setValue(1);
      pulse.setValue(1);
      return;
    }

    setIsRolling(true);
    spin.setValue(0);
    reveal.setValue(0.2);
    pulse.setValue(1);

    Animated.sequence([
      Animated.parallel([
        Animated.timing(spin, { duration: mode === "coin" ? 1150 : 950, easing: Easing.out(Easing.cubic), toValue: 1, useNativeDriver: true }),
        Animated.timing(reveal, { duration: 260, easing: Easing.out(Easing.quad), toValue: 1, useNativeDriver: true })
      ]),
      Animated.spring(pulse, { friction: 4, tension: 140, toValue: 1.08, useNativeDriver: true }),
      Animated.spring(pulse, { friction: 5, tension: 120, toValue: 1, useNativeDriver: true })
    ]).start(() => setIsRolling(false));
  };

  const reset = () => {
    if (isRolling) return;
    setResult(null);
    spin.setValue(0);
    reveal.setValue(0);
    pulse.setValue(1);
  };

  return { addChoice, canRoll, choices, draft, isRolling, mode, pulse, removeChoice, reset, result, reveal, roll, setDraft, setMode, spin };
}

export type RandomizerScreenState = ReturnType<typeof useRandomizerScreen>;
