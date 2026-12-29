import { useState } from "react";
import { View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { useHousehold, useHouseholdActions } from "../../hooks/useHousehold";
import { useAuthStore } from "../../store/auth.store";
import { useTokens } from "../../theme/useTokens";
import { HouseholdMember } from "../../types";
import { Avatar } from "../ui/Avatar";
import { Crown, KeyRound, LogOut, UserPlus, Users } from "../ui/icons";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { Text } from "../ui/Text";
import { InviteSheet } from "./InviteSheet";

/** Household members at most. The backend enforces the same limit. */
const MAX_MEMBERS = 2;

type HouseholdSettingsProps = {
  /** Leaves out the heading, for a page that already carries it. */
  hideTitle?: boolean;
  onEnterCode: () => void;
};

/** The "Haushalt" group of Einstellungen: invite, join, members, leave. */
export function HouseholdSettings({ hideTitle = false, onEnterCode }: HouseholdSettingsProps) {
  const tokens = useTokens();
  const userId = useAuthStore((state) => state.user?.id);
  const { household, isOwner } = useHousehold();
  const { leave, removeMember } = useHouseholdActions();
  const [inviting, setInviting] = useState(false);

  const confirmLeave = () =>
    showAlert("Haushalt verlassen?", "Geteilte Einträge bleiben beim Haushalt. Deine privaten Einträge behältst du.", [
      { style: "cancel", text: "Abbrechen" },
      { onPress: () => leave.mutate(), style: "destructive", text: "Verlassen" }
    ]);

  const confirmRemove = (member: HouseholdMember) =>
    showAlert(`${member.displayName} entfernen?`, "Die Person verliert den Zugriff auf alle geteilten Einträge.", [
      { style: "cancel", text: "Abbrechen" },
      { onPress: () => removeMember.mutate(member.id), style: "destructive", text: "Entfernen" }
    ]);

  const full = (household?.members.length ?? 0) >= MAX_MEMBERS;

  return (
    <View className="gap-2">
      {hideTitle ? null : (
        <Text className="px-1" variant="h5">
          Haushalt
        </Text>
      )}

      {household ? (
        <ListGroup>
          {household.members.map((member) => {
            const removing = removeMember.isPending && removeMember.variables === member.id;
            return (
              <ListRow
                dimmed={removing}
                leading={<Avatar person={member} size={32} />}
                key={member.id}
                onPress={isOwner && member.id !== userId && !removing ? () => confirmRemove(member) : undefined}
                right={member.role === "OWNER" ? <Crown color={tokens.tagAmberText} size={18} /> : undefined}
                subtitle={removing ? "Wird entfernt" : member.role === "OWNER" ? "Besitzer" : isOwner ? "Zum Entfernen tippen" : "Mitglied"}
                title={member.id === userId ? `${member.displayName} (du)` : member.displayName}
              />
            );
          })}
          <ListRow dimmed={full} icon={UserPlus} onPress={full ? undefined : () => setInviting(true)} subtitle={full ? "Der Haushalt ist voll" : "Zweite Person einladen"} title="Einladen" chevron={!full} />
          <ListRow dimmed={leave.isPending} destructive icon={LogOut} onPress={leave.isPending ? undefined : confirmLeave} subtitle={leave.isPending ? "Wird verlassen" : undefined} title="Haushalt verlassen" />
        </ListGroup>
      ) : (
        <>
          <ListGroup>
            <ListRow chevron icon={Users} iconTone="accent" onPress={() => setInviting(true)} subtitle="Routinen und Einkauf mit einer Person teilen" title="Haushalt teilen" />
            <ListRow chevron icon={KeyRound} onPress={onEnterCode} subtitle="Du hast eine Einladung bekommen" title="Code eingeben" />
          </ListGroup>
          <Text className="px-1" tone="muted" variant="bodyS">
            Ihr seht und erledigt dann dieselben Routinen und denselben Einkauf. Was du privat lässt, sieht nur du.
          </Text>
        </>
      )}

      <InviteSheet onClose={() => setInviting(false)} visible={inviting} />
    </View>
  );
}
