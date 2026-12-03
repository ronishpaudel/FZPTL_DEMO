import { useId, useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, X } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface DatePickerProps {
  label?: string;
  value?: Date;
  onChange: (date: Date | undefined) => void;
  minDate?: Date;
  placeholder?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  clearable?: boolean;
  disabled?: boolean;
}

export function DatePicker({
  label,
  value,
  onChange,
  minDate,
  placeholder = "Select date...",
  error,
  helperText,
  required,
  clearable = false,
  disabled = false,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const triggerId = useId();

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={triggerId} className="block text-sm font-medium text-slate-700">
          {label}
          {required && <span className="ml-1 text-rose-500">*</span>}
        </label>
      )}

      <Popover open={open} onOpenChange={setOpen}>
        <div className="relative flex items-center">
          <PopoverTrigger asChild>
            <button
              id={triggerId}
              type="button"
              disabled={disabled}
              aria-invalid={Boolean(error)}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-3.5 py-2 text-left text-sm transition-colors focus:outline-none focus:ring-2",
                error
                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                  : "border-[#D8D5CD] focus:border-[#0F766E] focus:ring-[#0F766E]/15",
                value ? "text-[#141413]" : "text-slate-400",
                disabled && "bg-slate-100 text-slate-500 cursor-not-allowed",
                clearable && value && "pr-9",
              )}
            >
              <span className="truncate">{value ? format(value, "PPP") : placeholder}</span>
              <CalendarIcon className="h-4 w-4 shrink-0 text-[#57564F]" aria-hidden="true" />
            </button>
          </PopoverTrigger>

          {clearable && value && !disabled && (
            <button
              type="button"
              onClick={() => onChange(undefined)}
              aria-label="Clear selected date"
              className="absolute right-9 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={value}
            onSelect={(nextDate) => {
              onChange(nextDate);
              if (nextDate) {
                setOpen(false);
              }
            }}
            disabled={minDate ? { before: minDate } : undefined}
            defaultMonth={value ?? minDate ?? new Date()}
          />
        </PopoverContent>
      </Popover>

      {error && <p className="text-xs text-rose-600">{error}</p>}
      {!error && helperText && <p className="text-xs text-slate-500">{helperText}</p>}
    </div>
  );
}
