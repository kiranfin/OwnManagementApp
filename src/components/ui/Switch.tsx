import { Switch as HeroSwitch } from "heroui-native";

type SwitchProps = {
  accessibilityLabel: string;
  disabled?: boolean;
  onChange: (value: boolean) => void;
  value: boolean;
};

/** Toggle, 48x28. On = accent track, off = sunken track. */
export function Switch({ accessibilityLabel, disabled, onChange, value }: SwitchProps) {
  return (
    <HeroSwitch
      accessibilityLabel={accessibilityLabel}
      className="h-7 w-12"
      isDisabled={disabled}
      isSelected={value}
      onSelectedChange={onChange}
    />
  );
}
