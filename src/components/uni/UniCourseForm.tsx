import { useState } from "react";
import { View } from "react-native";
import { UniColor, UniCourse } from "../../types";
import { Field } from "../ui/Field";
import { ColorChoice } from "../ui/ColorChoice";
import { useTagColorOptions } from "../ui/useTagColorOptions";

const MAX_ABBREVIATION = 4;
const MAX_TITLE = 120;

type UniCourseFormProps = {
  course: UniCourse;
  onChange: (changes: { abbreviation?: string; color?: UniColor; title?: string }) => void;
};

/** The name, the abbreviation and the color of a course. Texts are saved when the field is left, the color at once. */
export function UniCourseForm({ course, onChange }: UniCourseFormProps) {
  const colorOptions = useTagColorOptions();
  const [title, setTitle] = useState(course.title);
  const [abbreviation, setAbbreviation] = useState(course.abbreviation);

  // An empty field puts the saved text back instead of saving nothing.
  const commitTitle = () => {
    const trimmed = title.trim();

    if (!trimmed) setTitle(course.title);
    else if (trimmed !== course.title) onChange({ title: trimmed });
  };

  const commitAbbreviation = () => {
    const trimmed = abbreviation.trim();

    if (!trimmed) setAbbreviation(course.abbreviation);
    else if (trimmed !== course.abbreviation) onChange({ abbreviation: trimmed });
  };

  return (
    <View className="gap-3 rounded-md border border-line bg-surface p-4">
      <Field label="Name" maxLength={MAX_TITLE} onBlur={commitTitle} onChangeText={setTitle} onSubmitEditing={commitTitle} returnKeyType="done" value={title} />
      <Field autoCapitalize="characters" label="Kürzel" maxLength={MAX_ABBREVIATION} onBlur={commitAbbreviation} onChangeText={setAbbreviation} onSubmitEditing={commitAbbreviation} returnKeyType="done" value={abbreviation} />
      <ColorChoice onChange={(color) => onChange({ color })} options={colorOptions} value={course.color} />
    </View>
  );
}
