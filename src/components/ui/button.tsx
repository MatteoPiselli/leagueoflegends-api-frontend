import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type ButtonVariant = "primary" | "secondary" | "ghost" | "discord";
type ButtonSize = "md" | "lg" | "xl";

type ButtonStyle = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** For placement only (width, margin). A different look is a new variant, not a class override. */
  className?: string;
};

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-brand text-white hover:bg-brand-hover",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-raised",
  ghost: "text-ink-secondary hover:bg-raised hover:text-ink",
  discord: "bg-discord text-white hover:bg-discord-hover",
};

// Every size keeps the 44 px touch target.
const SIZES: Record<ButtonSize, string> = {
  md: "h-11 px-4 text-sm",
  lg: "h-13 px-6 text-base",
  xl: "h-15 px-7 text-base",
};

/** Button look, for elements that are not a <button> (a link that reads as an action). */
export function buttonClasses({ variant = "primary", size = "md", className }: ButtonStyle = {}): string {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors",
    "disabled:pointer-events-none disabled:opacity-50",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

type ButtonProps = ComponentProps<"button"> & ButtonStyle;

export function Button({ variant, size, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses({ variant, size, className })} {...props} />;
}
