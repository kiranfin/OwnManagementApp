import { useFinanceActions } from "../../hooks/useFinanceActions";
import { FinanceConnectionWithAccounts } from "../../types";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { AccountPickStep } from "./AccountPickStep";

type AccountVisibilitySheetProps = { connection: FinanceConnectionWithAccounts | null; onClose: () => void };

/** "Konten wählen" for a bank that is already connected: the same choice as the last step of connecting. */
export function AccountVisibilitySheet({ connection, onClose }: AccountVisibilitySheetProps) {
  const { setVisible } = useFinanceActions();

  return (
    <BottomSheet onClose={onClose} title="Konten wählen" visible={connection !== null}>
      <BottomSheetScrollView contentContainerStyle={{ paddingBottom: 32, paddingHorizontal: 20 }}>
        {connection ? (
          <AccountPickStep
            accounts={connection.accounts}
            institution={connection.institution}
            key={connection.id}
            onDone={(visibleIds) => setVisible.mutate({ connectionId: connection.id, visibleIds }, { onSuccess: onClose })}
            saving={setVisible.isPending}
          />
        ) : null}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
