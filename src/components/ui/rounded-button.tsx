import type { ButtonHTMLAttributes, CSSProperties } from "react";

import { TRANSPARENT } from "@/lib/constants";

interface RoundedButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Fill colour; defaults to the brand dark blue. */
  color?: string;
  textColor?: string;
  /** Minimum width in px (Flutter's MaterialButton.minWidth). */
  minWidth?: number;
}

/** Pill button from the Flutter app (`RoundedButton`). */
export function RoundedButton({
  color,
  textColor = "#FFFFFF",
  minWidth = 200,
  className = "",
  style,
  ...props
}: RoundedButtonProps) {
  const isTransparent = color === TRANSPARENT;
  const buttonStyle: CSSProperties = {
    backgroundColor: color && !isTransparent ? color : undefined,
    color: textColor,
    minWidth,
    ...style,
  };

  return (
    <button
      type="button"
      style={buttonStyle}
      className={`h-[60px] max-w-full rounded-full px-6 text-xl shadow-lg transition hover:brightness-110 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-blue disabled:opacity-50 ${
        color ? "" : "bg-dark-blue"
      } ${isTransparent ? "bg-transparent ring-1 ring-current/30" : ""} ${className}`}
      {...props}
    />
  );
}
