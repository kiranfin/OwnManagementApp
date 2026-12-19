import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { User } from "../../types";
import { Avatar } from "../ui/Avatar";
import { Camera, ChevronRight } from "../ui/icons";
import { Text } from "../ui/Text";

/** Top row of the account group in Einstellungen: the picture with a camera badge, name, email. Opens the profile sheet. */
export function ProfileCard({ onPress, user }: { onPress: () => void; user: User }) {
  const tokens = useTokens();
  const name = user.displayName?.trim() || user.email.split("@")[0];

  return (
    <Pressable accessibilityHint="Foto und Name ändern" accessibilityLabel={`Profil von ${name}`} accessibilityRole="button" className="min-h-20 flex-row items-center gap-3.5 px-4 py-3 active:opacity-70" onPress={onPress}>
      <View>
        <Avatar person={{ avatarUrl: user.avatarUrl, displayName: name, id: user.id }} size={64} />
        <View className="absolute -bottom-1 -right-1 size-7 items-center justify-center rounded-full border-2 border-surface bg-accent">
          <Camera color={tokens.onAccent} size={13} />
        </View>
      </View>
      <View className="min-w-0 flex-1 gap-0.5">
        <Text numberOfLines={1} variant="h5">
          {name}
        </Text>
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          {user.email}
        </Text>
      </View>
      <ChevronRight color={tokens.inkFaint} size={20} />
    </Pressable>
  );
}
