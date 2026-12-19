import { showAlert } from "../../store/alert.store";
import { useAuthStore } from "../../store/auth.store";
import { userErrorMessage } from "../../utils/errors";
import { Users } from "../ui/icons";
import { ListRow } from "../ui/ListGroup";
import { Switch } from "../ui/Switch";

type SharedPushRowProps = {
  /** Asks for the system permission, resolves to whether it was granted. */
  requestAccess: () => Promise<boolean>;
};

/** Switch for push messages about what the other household member does. Saved in the account, so it holds on every device. */
export function SharedPushRow({ requestAccess }: SharedPushRowProps) {
  const enabled = useAuthStore((state) => state.user?.pushSharedEnabled ?? true);
  const updateProfile = useAuthStore((state) => state.updateProfile);

  const toggle = async (next: boolean) => {
    if (next && !(await requestAccess())) return;

    try {
      await updateProfile({ pushSharedEnabled: next });
    } catch (error) {
      showAlert("Einstellung konnte nicht gespeichert werden", userErrorMessage(error));
    }
  };

  return (
    <ListRow
      icon={Users}
      right={<Switch accessibilityLabel="Geteilter Haushalt" onChange={toggle} value={enabled} />}
      subtitle="Wenn die andere Person etwas ändert"
      title="Geteilter Haushalt"
    />
  );
}
