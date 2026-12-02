import { AlertCircle, CheckCircle2, Info, AlertTriangle } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "./Button";

type AlertVariant = "error" | "success" | "warning" | "info";

interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  message: string;
  onRetry?: () => void;
  action?: ReactNode;
  className?: string;
}

const variantConfig: Record<AlertVariant, { wrapper: string; icon: typeof Info }> = {
  error: {
    wrapper: "border-rose-200 bg-rose-50 text-rose-900",
    icon: AlertCircle,
  },
  success: {
    wrapper: "border-emerald-200 bg-emerald-50 text-emerald-900",
    icon: CheckCircle2,
  },
  warning: {
    wrapper: "border-amber-200 bg-amber-50 text-amber-900",
    icon: AlertTriangle,
  },
  info: {
    wrapper: "border-blue-200 bg-blue-50 text-blue-900",
    icon: Info,
  },
};

export function Alert({
  variant = "error",
  title,
  message,
  onRetry,
  action,
  className = "",
}: AlertProps) {
  const { wrapper, icon: Icon } = variantConfig[variant];

  return (
    <div
      role="alert"
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-4 ${wrapper} ${className}`}
    >
      <div className="flex items-start gap-3">
        <Icon className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-sm">
          {title && <p className="font-semibold">{title}</p>}
          <p className={title ? "mt-0.5 opacity-90" : ""}>{message}</p>
        </div>
      </div>
      {(onRetry || action) && (
        <div className="shrink-0">
          {action}
          {onRetry && (
            <Button variant="outline" size="sm" onClick={onRetry}>
              Retry
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
