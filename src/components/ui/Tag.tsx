import { View } from "react-native";
import { UserColor } from "../../types/tag";
import { Text } from "./Text";
import { useColorLook } from "./useColorLook";

export type TagTone = "accent" | "blue" | "green" | "amber" | "red" | "plum" | "teal" | "stone";

export const tagClasses: Record<TagTone, { box: string; text: string }> = {
  accent: { box: "bg-accent-soft", text: "text-accent-text" },
  amber: { box: "bg-tag-amber", text: "text-tag-amber-text" },
  blue: { box: "bg-tag-blue", text: "text-tag-blue-text" },
  green: { box: "bg-tag-green", text: "text-tag-green-text" },
  plum: { box: "bg-tag-plum", text: "text-tag-plum-text" },
  red: { box: "bg-tag-red", text: "text-tag-red-text" },
  stone: { box: "bg-tag-stone", text: "text-tag-stone-text" },
  teal: { box: "bg-tag-teal", text: "text-tag-teal-text" }
};

type TagProps = {
  /** A color the user chose, it wins over `tone`. */
  color?: UserColor;
  label: string;
  /** Past calendar entries are shown faint. */
  past?: boolean;
  tone?: TagTone;
};

/** Small rectangular label (radius 6): calendar entries, lanes, note tags. */
export function Tag({ color, label, past, tone = "stone" }: TagProps) {
  const look = useColorLook()(color ?? tone);

  return (
    <View className={`h-5 justify-center self-start rounded-xs px-1.5 ${look.box} ${past ? "opacity-55" : ""}`} style={look.boxStyle}>
      <Text className={look.text} style={look.textStyle} numberOfLines={1} variant="caption">
        {label}
      </Text>
    </View>
  );
}
