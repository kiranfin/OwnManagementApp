import { useEffect } from "react";
import { Share, View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { useHouseholdActions } from "../../hooks/useHousehold";
import { inviteExpiryText, inviteShareText } from "../../utils/invite";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { RefreshCw, Share as ShareIcon } from "../ui/icons";
import { LoadingIndicator } from "../ui/LoadingIndicator";
import { Text } from "../ui/Text";

type InviteSheetProps = { onClose: () => void; visible: boolean };

/**
 * Creates a code when it opens (the backend shows a code only once, so there is no old one to read back) and
 * hands it to the share sheet. The household itself is created together with the first code.
 */
export function InviteSheet({ onClose, visible }: InviteSheetProps) {
  const { createInvite } = useHouseholdActions();
  const { isPending, mutate, data: invite } = createInvite;

  useEffect(() => {
    if (visible) mutate();
  }, [mutate, visible]);

  const share = async () => {
    if (!invite) return;
    try {
      await Share.share({ message: inviteShareText(invite.code, invite.link) });
    } catch (error) {
      showAlert("Teilen nicht möglich", error instanceof Error ? error.message : "Fehler");
    }
  };

  return (
    <BottomSheet onClose={onClose} title="Zum Haushalt einladen" visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 18, paddingBottom: 28, paddingHorizontal: 20 }}>
        <Text tone="muted" variant="bodyS">
          Schick den Code oder den Link an die Person, mit der du Haushalt und Einkauf teilen willst. Er gilt für eine Person.
        </Text>

        <View className="items-center gap-2 rounded-md bg-surface-sunken px-4 py-6">
          {isPending || !invite ? (
            <LoadingIndicator />
          ) : (
            <>
              <Text accessibilityLabel={`Code ${invite.code.split("").join(" ")}`} className="tracking-[8px]" variant="h1">
                {invite.code}
              </Text>
              <Text tone="muted" variant="bodyS">
                {inviteExpiryText(invite.expiresAt)}
              </Text>
            </>
          )}
        </View>

        <View className="gap-2">
          <Button disabled={!invite || isPending} icon={ShareIcon} onPress={() => void share()}>
            Link teilen
          </Button>
          <Button disabled={isPending} icon={RefreshCw} onPress={() => mutate()} variant="outline">
            Neuen Code erstellen
          </Button>
        </View>

        <Text tone="muted" variant="bodyS">
          Ein neuer Code macht den alten ungültig.
        </Text>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
