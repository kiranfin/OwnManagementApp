import { View } from "react-native";
import { useAuthStore } from "../../store/auth.store";
import { HouseholdMember, PersonRef } from "../../types";
import { Avatar } from "../ui/Avatar";
import { Chip, ChipRow } from "../ui/Chip";
import { Repeat } from "../ui/icons";
import { Text } from "../ui/Text";
import { ASSIGN_BOTH, ASSIGN_ROTATE, rotationHint } from "./assignment";

type AssignmentFieldProps = {
  /** Who has the turn now, shown in the hint of Abwechselnd. The user for a new routine. */
  holder: PersonRef | null;
  members: HouseholdMember[];
  onChange: (assignment: string) => void;
  value: string;
};

/** "Zuständig" of a shared routine: both, one of the two people, or abwechselnd. */
export function AssignmentField({ holder, members, onChange, value }: AssignmentFieldProps) {
  const myId = useAuthStore((state) => state.user?.id);

  return (
    <View className="gap-2">
      <Text tone="soft" variant="labelS">
        Zuständig
      </Text>
      <ChipRow>
        <Chip active={value === ASSIGN_BOTH} label="Ihr beide" onPress={() => onChange(ASSIGN_BOTH)} />
        {members.map((member) => (
          <Chip active={value === member.id} key={member.id} leading={<Avatar person={member} size={24} />} label={member.id === myId ? "Ich" : member.displayName} onPress={() => onChange(member.id)} />
        ))}
        <Chip active={value === ASSIGN_ROTATE} icon={Repeat} label="Abwechselnd" onPress={() => onChange(ASSIGN_ROTATE)} />
      </ChipRow>
      {value === ASSIGN_ROTATE ? (
        <Text tone="muted" variant="bodyS">
          {rotationHint(holder, myId)}
        </Text>
      ) : null}
    </View>
  );
}
