import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { Input, InputRef } from "../../components/ui/Input";
import { showAlert } from "../../store/alert.store";
import { householdsApi } from "../../api/households.api";
import { CodeBoxes, CodeState } from "../../components/household/CodeBoxes";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Field } from "../../components/ui/Field";
import { LoadingIndicator } from "../../components/ui/LoadingIndicator";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Text } from "../../components/ui/Text";
import { useHousehold, useHouseholdActions } from "../../hooks/useHousehold";
import type { SettingsStackParamList } from "../../navigation/MainTabs";
import { useAuthStore } from "../../store/auth.store";
import { userErrorMessage } from "../../utils/errors";
import { INVITE_CODE_LENGTH, inviteExpiryText, normalizeInviteCode } from "../../utils/invite";

type JoinHouseholdScreenProps = NativeStackScreenProps<SettingsStackParamList, "JoinHousehold">;

/**
 * Join the household of someone else with a code: typed here, or filled in from an invite link. The code is
 * checked as soon as it is complete, so the person sees who invited them before they join.
 */
export function JoinHouseholdScreen({ navigation, route }: JoinHouseholdScreenProps) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const { household } = useHousehold();
  const { join } = useHouseholdActions();
  const input = useRef<InputRef>(null);
  const [code, setCode] = useState(() => normalizeInviteCode(route.params?.code ?? ""));
  const [name, setName] = useState("");
  const [focused, setFocused] = useState(false);

  // A second link while the screen is open replaces the code.
  useEffect(() => {
    if (route.params?.code) setCode(normalizeInviteCode(route.params.code));
  }, [route.params?.code]);

  const complete = code.length === INVITE_CODE_LENGTH;
  const preview = useQuery({
    enabled: complete && Boolean(token),
    queryFn: () => householdsApi.previewInvite(token, code),
    // A wrong code stays wrong, and every try counts against the backend's limit.
    retry: false,
    // Not under the "households" root: that one is kept on the device.
    queryKey: ["household-invite", code]
  });

  const needsName = !user?.displayName?.trim();
  const state: CodeState = !complete ? "idle" : preview.isError ? "invalid" : preview.isSuccess ? "valid" : "idle";
  const canJoin = preview.isSuccess && !household && (!needsName || Boolean(name.trim())) && !join.isPending;

  const submit = async () => {
    try {
      if (needsName) await updateProfile({ displayName: name.trim() });
      await join.mutateAsync(code);
      navigation.popToTop();
    } catch (error) {
      showAlert("Beitreten nicht möglich", userErrorMessage(error));
    }
  };

  return (
    <Screen>
      <ScreenHeader onBack={navigation.goBack} subtitle="Mit einem Code" title="Haushalt beitreten" />

      <Text tone="muted" variant="body">
        Gib den Code ein, den du bekommen hast.
      </Text>

      <Pressable accessibilityLabel="Code eingeben" accessibilityRole="button" onPress={() => input.current?.focus()}>
        <CodeBoxes focusAt={focused && !complete ? code.length : undefined} state={state} value={code} />
        <Input
          accessibilityLabel="Einladungscode"
          autoCapitalize="characters"
          autoCorrect={false}
          autoFocus={!code}
          caretHidden
          className="absolute size-full opacity-0"
          maxLength={INVITE_CODE_LENGTH * 2}
          onBlur={() => setFocused(false)}
          format={normalizeInviteCode}
          onChangeText={setCode}
          onFocus={() => setFocused(true)}
          ref={input}
          value={code}
        />
      </Pressable>

      {complete && preview.isPending ? <LoadingIndicator /> : null}
      {complete && preview.isError ? (
        <Text tone="danger" variant="body">
          {userErrorMessage(preview.error)}
        </Text>
      ) : null}
      {preview.isSuccess ? (
        <View className="gap-1 rounded-md bg-accent-soft p-4">
          <Text variant="h5">{`${preview.data.inviterName} lädt dich ein`}</Text>
          <Text tone="soft" variant="bodyS">
            {inviteExpiryText(preview.data.expiresAt)}
          </Text>
        </View>
      ) : null}

      {preview.isSuccess && needsName ? (
        <Field helper="So sieht dich die andere Person." label="Dein Name" maxLength={40} onChangeText={setName} placeholder="z. B. Lea" returnKeyType="done" value={name} />
      ) : null}

      {household ? (
        <Text tone="danger" variant="body">
          Du bist schon in einem Haushalt. Verlasse ihn zuerst in den Einstellungen.
        </Text>
      ) : null}

      <Button disabled={!canJoin} loading={join.isPending} onPress={() => void submit()}>
        Beitreten
      </Button>
    </Screen>
  );
}
