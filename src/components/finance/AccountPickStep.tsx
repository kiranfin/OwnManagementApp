import { useState } from "react";
import { View } from "react-native";
import { FinanceAccount } from "../../types";
import { accountName } from "../../utils/financeView";
import { Button } from "../ui/Button";
import { Checkbox } from "../ui/Checkbox";
import { CheckCircle2 } from "../ui/icons";
import { Text } from "../ui/Text";

type AccountPickStepProps = {
  accounts: FinanceAccount[];
  institution: string;
  onDone: (visibleIds: string[]) => void;
  saving: boolean;
};

/** Step 3: which of the accounts the bank reported the app should show. The current account is on from the start. */
export function AccountPickStep({ accounts, institution, onDone, saving }: AccountPickStepProps) {
  const [picked, setPicked] = useState(() => new Set(accounts.filter((account) => account.visible).map((account) => account.id)));
  const toggle = (id: string) =>
    setPicked((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <View className="gap-5">
      <View className="flex-row items-center gap-2">
        <CheckCircle2 color="currentColor" size={20} />
        <Text variant="h6">{`${institution} ist verbunden`}</Text>
      </View>
      <Text tone="soft" variant="body">
        Diese Konten hat die Bank gemeldet. Welche soll die App zeigen?
      </Text>
      <View className="overflow-hidden rounded-md border border-line bg-surface px-2">
        {accounts.map((account, index) => (
          <View className={`min-h-14 flex-row items-center gap-1 ${index > 0 ? "border-t border-line" : ""}`} key={account.id}>
            <Checkbox accessibilityLabel={accountName(account)} checked={picked.has(account.id)} onChange={() => toggle(account.id)} />
            <View className="min-w-0 flex-1">
              <Text numberOfLines={1} variant="h6">
                {accountName(account)}
              </Text>
              <Text numberOfLines={1} tone="muted" variant="bodyS">
                {account.ibanMasked ?? account.institution}
              </Text>
            </View>
          </View>
        ))}
      </View>
      <Button disabled={picked.size === 0} loading={saving} onPress={() => onDone([...picked])}>
        {picked.size === 1 ? "1 Konto anzeigen" : `${picked.size} Konten anzeigen`}
      </Button>
    </View>
  );
}
