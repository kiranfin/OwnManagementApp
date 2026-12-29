import { useState } from "react";
import { View } from "react-native";
import { useAuthStore } from "../../store/auth.store";
import { LogOut, UserRound } from "../ui/icons";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { ProfileCard } from "./ProfileCard";
import { ProfileSheet } from "./ProfileSheet";

/** The signed in user with the profile sheet, switching the account and signing out. */
export function AccountGroup() {
  const [editingProfile, setEditingProfile] = useState(false);
  const logout = useAuthStore((state) => state.logout);
  const savedAccounts = useAuthStore((state) => state.savedAccounts);
  const showLogin = useAuthStore((state) => state.showLogin);
  const user = useAuthStore((state) => state.user);

  return (
    <View>
      <ListGroup>
        {user ? <ProfileCard onPress={() => setEditingProfile(true)} user={user} /> : null}
        <ListRow chevron icon={UserRound} onPress={showLogin} title="Account wechseln" value={`${savedAccounts.length}`} />
        <ListRow destructive icon={LogOut} onPress={logout} title="Abmelden" />
      </ListGroup>
      <ProfileSheet onClose={() => setEditingProfile(false)} visible={editingProfile} />
    </View>
  );
}
