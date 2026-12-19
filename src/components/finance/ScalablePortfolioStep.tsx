import { useState } from "react";
import { View } from "react-native";
import { ScalablePortfolio } from "../../types";
import { Button } from "../ui/Button";
import { RadioList } from "../ui/RadioList";
import { Text } from "../ui/Text";

type ScalablePortfolioStepProps = { onDone: (portfolioId: string) => void; portfolios: ScalablePortfolio[]; saving: boolean };

/** Step 3: Scalable can have several depots, the app shows one of them. */
export function ScalablePortfolioStep({ onDone, portfolios, saving }: ScalablePortfolioStepProps) {
  const [picked, setPicked] = useState(portfolios[0]?.id ?? "");

  return (
    <View className="gap-5">
      <Text variant="h5">Scalable ist verbunden</Text>
      <Text tone="soft" variant="body">
        Welches Depot soll die App zeigen?
      </Text>
      <RadioList onChange={setPicked} options={portfolios.map((portfolio) => ({ label: portfolio.name, value: portfolio.id }))} value={picked} />
      <Text tone="muted" variant="bodyS">
        Scalable lässt eine Anmeldung höchstens 7 Tage laufen. Einen Tag vorher bekommst du eine Erinnerung.
      </Text>
      <Button disabled={picked === ""} loading={saving} onPress={() => onDone(picked)}>
        Fertig
      </Button>
    </View>
  );
}
