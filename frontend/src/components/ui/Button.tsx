import type { ButtonHTMLAttributes, Ref } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "outline" | "danger" | "ghost";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  ref?: Ref<HTMLButtonElement>;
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
  icon: "size-8 p-0",
};

export function buttonVariants({
  variant = "primary",
  size = "md",
  className = "",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  return cn(
    "inline-flex cursor-pointer items-center justify-center rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed",
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

export function Button({
  variant = "primary",
  size = "md",
  isLoading = false,
  disabled,
  className = "",
  children,
  type = "button",
  ref,
  ...props
}: ButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={buttonVariants({ variant, size, className })}
      {...props}
    >
      {isLoading && (
        <span className="inline-flex items-center gap-1" aria-hidden="true">
          <span className="h-1.5 w-1.5 rounded-full bg-current opacity-85 animate-pulse" />
          <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60 animate-pulse" />
        </span>
      )}
      {children}
    </button>
  );
}
