import { ComponentProps } from "react";
import { Text as NativeText } from "react-native";
import { tv, VariantProps } from "tailwind-variants";

const text = tv({
  base: "",
  variants: {
    variant: {
      numeral: "text-[64px] leading-[60px] font-bold tracking-[-1.9px]",
      h1: "text-[32px] leading-[38px] font-bold tracking-[-0.3px]",
      h2: "text-[26px] leading-8 font-bold",
      h3: "text-[22px] leading-7 font-bold",
      h4: "text-xl leading-[26px] font-bold",
      h5: "text-lg leading-6 font-semibold",
      h6: "text-base leading-[22px] font-semibold",
      bodyL: "text-[17px] leading-6 font-normal",
      body: "text-base leading-[22px] font-medium",
      bodyS: "text-sm leading-[18px] font-normal",
      caption: "text-xs leading-4 font-semibold",
      label: "text-base leading-5 font-semibold",
      labelS: "text-sm leading-[18px] font-semibold"
    },
    tone: {
      ink: "text-ink",
      soft: "text-ink-soft",
      muted: "text-ink-muted",
      faint: "text-ink-faint",
      accent: "text-accent-text",
      onAccent: "text-on-accent",
      danger: "text-danger-text",
      success: "text-success-text",
      warning: "text-warning-text"
    }
  },
  defaultVariants: { variant: "body", tone: "ink" }
});

type TextProps = ComponentProps<typeof NativeText> & VariantProps<typeof text> & {
  /** Tabular figures, so times, counts, prices and days line up. */
  tabular?: boolean;
};

/**
 * The one text component. Variants are the type scale of the design system
 * (numeral, h1 to h6, bodyL, body, bodyS, caption, label, labelS), tones are the ink colors.
 */
export function Text({ className, style, tabular, tone, variant, ...props }: TextProps) {
  return (
    <NativeText
      className={text({ className, tone, variant })}
      style={tabular ? [{ fontVariant: ["tabular-nums"] }, style] : style}
      {...props}
    />
  );
}
