import { useEffect, useState } from "react";
import { View } from "react-native";
import { AlertButton, AlertRequest, AlertTone, useAlertStore } from "../../store/alert.store";
import { Tokens } from "../../theme/palette";
import { useTokens } from "../../theme/useTokens";
import { Button, ButtonVariant } from "./Button";
import { Dialog } from "./Dialog";
import { AlertCircle, CheckCircle2, IconComponent, Info, TriangleAlert } from "./icons";
import { Text } from "./Text";

type ToneLook = { disc: string; icon: IconComponent; iconColor: (tokens: Tokens) => string };

/** Icon and colors per tone: the tone shows in a soft disc above the title, the card itself stays calm. */
const TONES: Record<AlertTone, ToneLook> = {
  error: { disc: "bg-danger-soft", icon: AlertCircle, iconColor: (tokens) => tokens.dangerText },
  info: { disc: "bg-accent-soft", icon: Info, iconColor: (tokens) => tokens.accentText },
  success: { disc: "bg-success-soft", icon: CheckCircle2, iconColor: (tokens) => tokens.successText },
  warning: { disc: "bg-warning-soft", icon: TriangleAlert, iconColor: (tokens) => tokens.warningText }
};

const ICON_SIZE = 24;

/**
 * Renders the dialogs of `showAlert` one after another, replacing the system alert. Mounted once in `App.tsx`. The scrim and the
 * back button dismiss a dialog without running any button, like a cancelable system alert.
 */
export function AlertHost() {
  const current = useAlertStore((state) => state.queue[0] ?? null);
  const close = useAlertStore((state) => state.close);
  // The card keeps its content while the dialog fades out, after the queue is already empty.
  const [shown, setShown] = useState<AlertRequest | null>(current);

  useEffect(() => {
    if (current) setShown(current);
  }, [current]);

  const request = current ?? shown;

  const press = (button: AlertButton) => {
    // Closing first lets the button open the next dialog, which then takes the card's place.
    close();
    button.onPress?.();
  };

  return (
    <Dialog className="max-w-[380px] gap-5 p-5" onClose={close} visible={Boolean(current)}>
      {request ? <AlertCard onPress={press} request={request} /> : null}
    </Dialog>
  );
}

type AlertCardProps = {
  onPress: (button: AlertButton) => void;
  request: AlertRequest;
};

function AlertCard({ onPress, request }: AlertCardProps) {
  const tokens = useTokens();
  const look = TONES[request.tone];
  const Icon = look.icon;

  return (
    <View className="gap-5">
      <View accessibilityRole="alert" className="items-center gap-3">
        <View className={`size-12 items-center justify-center rounded-full ${look.disc}`}>
          <Icon color={look.iconColor(tokens)} size={ICON_SIZE} />
        </View>
        <View className="gap-1.5">
          <Text className="text-center" variant="h5">
            {request.title}
          </Text>
          {request.message ? (
            <Text className="text-center" tone="soft" variant="body">
              {request.message}
            </Text>
          ) : null}
        </View>
      </View>
      <AlertButtons buttons={request.buttons} onPress={onPress} />
    </View>
  );
}

function variantOf(button: AlertButton): ButtonVariant {
  if (button.style === "destructive") return "danger";
  if (button.style === "cancel") return "outline";
  return "primary";
}

type AlertButtonsProps = {
  buttons: AlertButton[];
  onPress: (button: AlertButton) => void;
};

/** One or two buttons share a row (the cancel button first), three or more stack with the cancel button last. */
function AlertButtons({ buttons, onPress }: AlertButtonsProps) {
  const row = buttons.length <= 2;
  const ordered = row ? buttons : [...buttons.filter((button) => button.style !== "cancel"), ...buttons.filter((button) => button.style === "cancel")];

  return (
    <View className={row ? "flex-row gap-2.5" : "gap-2.5"}>
      {ordered.map((button) => (
        <Button block={!row} key={button.text} onPress={() => onPress(button)} style={row ? { flex: 1 } : undefined} variant={variantOf(button)}>
          {button.text}
        </Button>
      ))}
    </View>
  );
}
