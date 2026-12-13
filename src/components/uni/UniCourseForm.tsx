import { useState } from "react";
import { View } from "react-native";
import { UniColor, UniCourse } from "../../types";
import { Field } from "../ui/Field";
import { UniColorDots } from "./UniColorDots";

const MAX_ABBREVIATION = 4;

type UniCourseFormProps = {
  course: UniCourse;
  onChange: (changes: { abbreviation?: string; color?: UniColor }) => void;
};

/** The abbreviation and the color of a course. The abbreviation is saved when the field is left, the color at once. */
export function UniCourseForm({ course, onChange }: UniCourseFormProps) {
  const [abbreviation, setAbbreviation] = useState(course.abbreviation);

  const commit = () => {
    const trimmed = abbreviation.trim();

    if (!trimmed) setAbbreviation(course.abbreviation);
    else if (trimmed !== course.abbreviation) onChange({ abbreviation: trimmed });
  };

  return (
    <View className="gap-3 rounded-md border border-line bg-surface p-4">
      <Field autoCapitalize="characters" label="Kürzel" maxLength={MAX_ABBREVIATION} onBlur={commit} onChangeText={setAbbreviation} onSubmitEditing={commit} returnKeyType="done" value={abbreviation} />
      <UniColorDots onChange={(color) => onChange({ color })} value={course.color} />
    </View>
  );
}
