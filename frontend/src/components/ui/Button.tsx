import type { ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";

type ButtonVariant = "primary" | "secondary" | "outline" | "danger" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#0F766E] text-white hover:bg-[#115E59] focus-visible:ring-[#0F766E] disabled:bg-[#0F766E]/60",
  secondary:
    "bg-[#141413] text-white hover:bg-[#2A2A28] focus-visible:ring-[#141413] disabled:bg-[#141413]/50",
  outline:
    "border border-[#D8D5CD] bg-white text-[#141413] hover:bg-[#F3F1EC] focus-visible:ring-[#0F766E] disabled:text-stone-400",
  danger:
    "bg-rose-700 text-white hover:bg-rose-800 focus-visible:ring-rose-600 disabled:bg-rose-400",
  ghost:
    "bg-transparent text-[#57564F] hover:bg-[#ECEAE3] hover:text-[#141413] focus-visible:ring-[#57564F] disabled:text-stone-400",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs gap-1.5",
  md: "px-4 py-2 text-sm gap-2",
  lg: "px-5 py-2.5 text-sm gap-2",
};

export function Button({
  variant = "primary",
  size = "md",
  isLoading = false,
  disabled,
  className = "",
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
