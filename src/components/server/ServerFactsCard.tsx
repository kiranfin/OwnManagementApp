import { View } from "react-native";
import { ServerView } from "../../types";
import { serverFacts } from "../../utils/server";
import { Text } from "../ui/Text";
import { SectionTitle } from "../ui/Typography";

/** "Über den Server": provider, address, hardware and the other facts. Nothing is rendered when there are none. */
export function ServerFactsCard({ server }: { server: ServerView }) {
  const facts = serverFacts(server);
  if (!facts.length) return null;

  return (
    <View className="gap-2.5">
      <SectionTitle>Über den Server</SectionTitle>
      <View className="rounded-md border border-line bg-surface px-4">
        {facts.map((fact, index) => (
          <View className={`flex-row justify-between gap-3 py-3 ${index > 0 ? "border-t border-line" : ""}`} key={fact.label}>
            <Text tone="muted" variant="body">
              {fact.label}
            </Text>
            <Text className="shrink text-right" tabular variant="label">
              {fact.value}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
