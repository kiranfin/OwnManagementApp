import { useEffect, useState } from "react";
import { View } from "react-native";
import { useAuthStore } from "../../store/auth.store";
import { PersonRef } from "../../types";
import { authedImageSource } from "../../utils/authedImage";
import { personInitials } from "../../utils/people";
import { AuthedImage } from "./AuthedImage";
import { Text } from "./Text";

export type AvatarSize = 24 | 32 | 64 | 112;

const INITIALS_VARIANT = { 24: "caption", 32: "labelS", 64: "h3", 112: "h1" } as const;

/** The 2 px edge in the surface color that separates avatars that overlap or sit in a corner. */
const RING_WIDTH = 2;

type AvatarProps = {
  /** The signed in user's own marker is accent, the other person's plum. Defaults to whether `person` is the signed in user. */
  mine?: boolean;
  person: Pick<PersonRef, "avatarUrl" | "displayName" | "id">;
  /** Surface colored edge for stacks and corners. */
  ring?: boolean;
  size: AvatarSize;
};

/**
 * Profile picture of a person, or their initials when there is none (or it cannot be loaded). The picture of the signed in
 * user shows the local copy right after it was chosen. Used on routines, history, Einkauf rows, Einstellungen and the profile sheet.
 */
export function Avatar({ mine, person, ring = false, size }: AvatarProps) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const myId = useAuthStore((state) => state.user?.id);
  const preview = useAuthStore((state) => state.avatarPreviewUri);
  const [failed, setFailed] = useState(false);
  const own = mine ?? person.id === myId;
  const isMe = person.id === myId;
  const uri = isMe && preview ? preview : null;
  const source = uri ? { uri } : person.avatarUrl ? authedImageSource(person.avatarUrl, token) : null;

  useEffect(() => setFailed(false), [person.avatarUrl, preview]);

  return (
    <View
      accessibilityLabel={`Von ${person.displayName}`}
      accessible
      className={`items-center justify-center overflow-hidden rounded-full ${own ? "bg-accent-soft" : "bg-tag-plum"} ${ring ? "border-surface" : ""}`}
      style={{ borderWidth: ring ? RING_WIDTH : 0, height: size, width: size }}
    >
      {source && !failed ? (
        <AuthedImage onError={() => setFailed(true)} resizeMethod="resize" resizeMode="cover" source={source} style={{ height: "100%", width: "100%" }} />
      ) : (
        <Text className={own ? "text-accent-text" : "text-tag-plum-text"} variant={INITIALS_VARIANT[size]}>
          {personInitials(person)}
        </Text>
      )}
    </View>
  );
}
