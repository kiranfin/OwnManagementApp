import { View } from "react-native";
import { TransitStop } from "../../types";
import { Field } from "../ui/Field";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { Text } from "../ui/Text";

type StopSearchFieldProps = {
  label: string;
  onChange: (value: string) => void;
  onSelect: (stop: TransitStop) => void;
  placeholder: string;
  query: string;
  results: TransitStop[];
  selected: TransitStop | null;
};

/** Text field with the matching stops below it. The picked stop is shown by its full name. */
export function StopSearchField({ label, onChange, onSelect, placeholder, query, results, selected }: StopSearchFieldProps) {
  return (
    <View className="gap-2">
      <Field label={label} onChangeText={onChange} placeholder={placeholder} value={query} />
      {selected ? (
        <Text tone="accent" variant="labelS">
          {selected.name}
        </Text>
      ) : null}
      {results.length ? (
        <ListGroup>
          {results.map((stop) => (
            <ListRow key={stop.id} onPress={() => onSelect(stop)} subtitle={stop.name} title={stop.shortName} value={stop.stopId ?? undefined} />
          ))}
        </ListGroup>
      ) : null}
    </View>
  );
}

/** Symbol and name in one row, shared by the place and connection forms. */
export function NameRow({ icon, namePlaceholder, onChangeIcon, onChangeName, name }: { icon: string; name: string; namePlaceholder: string; onChangeIcon: (icon: string) => void; onChangeName: (name: string) => void }) {
  return (
    <View className="flex-row gap-3">
      <View className="w-20">
        <Field label="Symbol" maxLength={2} onChangeText={onChangeIcon} value={icon} />
      </View>
      <View className="flex-1">
        <Field autoFocus label="Name" onChangeText={onChangeName} placeholder={namePlaceholder} value={name} />
      </View>
    </View>
  );
}
