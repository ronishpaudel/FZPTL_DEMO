import { useId, useState } from "react";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { TimeClock } from "@mui/x-date-pickers/TimeClock";
import type { TimeView } from "@mui/x-date-pickers/models";
import dayjs, { type Dayjs } from "dayjs";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const muiClockTheme = createTheme({
  palette: {
    primary: {
      main: "#0F766E",
      contrastText: "#FFFFFF",
    },
    text: {
      primary: "#141413",
      secondary: "#57564F",
    },
  },
  typography: {
    fontFamily: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
  },
});

export interface TimeValue {
  hours: number;
  minutes: number;
}

interface MuiTimeClockFieldProps {
  label?: string;
  value: TimeValue | null;
  onChange: (value: TimeValue) => void;
  minTime?: Dayjs;
  placeholder?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
}

function toDayjs(value: TimeValue | null): Dayjs {
  const base = dayjs().startOf("day");
  if (!value) {
    return base.hour(10).minute(0);
  }
  return base.hour(value.hours).minute(value.minutes);
}

export function MuiTimeClockField({
  label,
  value,
  onChange,
  minTime,
  placeholder = "Select time...",
  error,
  helperText,
  required,
  disabled = false,
}: MuiTimeClockFieldProps) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<TimeView>("hours");
  const triggerId = useId();

  const currentDayjs = toDayjs(value);
  const isPm = currentDayjs.hour() >= 12;
  const displayHour12 = currentDayjs.format("hh");
  const displayMinute = currentDayjs.format("mm");

  const handleClockChange = (next: Dayjs | null, selectionState?: "partial" | "shallow" | "finish") => {
    if (!next) return;
    onChange({ hours: next.hour(), minutes: next.minute() });
    if (view === "minutes" && selectionState === "finish") {
      setOpen(false);
    }
  };

  const handleToggleMeridiem = (targetPm: boolean) => {
    const hour = currentDayjs.hour();
    let nextHour = hour;
    if (targetPm && hour < 12) nextHour = hour + 12;
    if (!targetPm && hour >= 12) nextHour = hour - 12;
    onChange({ hours: nextHour, minutes: currentDayjs.minute() });
  };

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={triggerId} className="block text-sm font-medium text-slate-700">
          {label}
          {required && <span className="ml-1 text-rose-500">*</span>}
        </label>
      )}

      <Popover
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (nextOpen) setView("hours");
        }}
      >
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
            )}
          >
            <span className="font-mono-code text-sm">
              {value ? currentDayjs.format("hh:mm A") : placeholder}
            </span>
            <Clock className="h-4 w-4 shrink-0 text-[#57564F]" aria-hidden="true" />
          </button>
        </PopoverTrigger>

        <PopoverContent className="w-[310px] p-0 overflow-hidden" align="start">
          <div className="flex items-center justify-between border-b border-[#E4E2DC] bg-[#F7F6F2] px-4 py-3">
            <div className="flex items-baseline gap-1 font-mono-code">
              <button
                type="button"
                onClick={() => setView("hours")}
                className={cn(
                  "rounded-md px-2 py-1 text-2xl font-semibold transition-colors",
                  view === "hours"
                    ? "bg-[#0F766E] text-white"
                    : "text-[#141413] hover:bg-[#ECEAE3]",
                )}
              >
                {displayHour12}
              </button>
              <span className="text-xl font-semibold text-[#57564F]">:</span>
              <button
                type="button"
                onClick={() => setView("minutes")}
                className={cn(
                  "rounded-md px-2 py-1 text-2xl font-semibold transition-colors",
                  view === "minutes"
                    ? "bg-[#0F766E] text-white"
                    : "text-[#141413] hover:bg-[#ECEAE3]",
                )}
              >
                {displayMinute}
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => handleToggleMeridiem(false)}
                className={cn(
                  "rounded px-2 py-0.5 text-xs font-semibold transition-colors",
                  !isPm
                    ? "bg-[#141413] text-white"
                    : "bg-white text-[#57564F] border border-[#E4E2DC] hover:bg-[#ECEAE3]",
                )}
              >
                AM
              </button>
              <button
                type="button"
                onClick={() => handleToggleMeridiem(true)}
                className={cn(
                  "rounded px-2 py-0.5 text-xs font-semibold transition-colors",
                  isPm
                    ? "bg-[#141413] text-white"
                    : "bg-white text-[#57564F] border border-[#E4E2DC] hover:bg-[#ECEAE3]",
                )}
              >
                PM
              </button>
            </div>
          </div>

          <ThemeProvider theme={muiClockTheme}>
            <LocalizationProvider dateAdapter={AdapterDayjs}>
              <div className="flex justify-center bg-white py-2">
                <TimeClock
                  ampm
                  views={["hours", "minutes"]}
                  view={view}
                  onViewChange={(nextView) => setView(nextView)}
                  value={currentDayjs}
                  onChange={handleClockChange}
                  minTime={minTime}
                />
              </div>
            </LocalizationProvider>
          </ThemeProvider>

          <div className="flex items-center justify-between border-t border-[#E4E2DC] bg-[#F7F6F2] px-4 py-2.5">
            <span className="text-xs text-[#57564F]">
              {view === "hours" ? "Pick hour" : "Pick minutes"}
            </span>
            <Button size="sm" onClick={() => setOpen(false)}>
              Done
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      {error && <p className="text-xs text-rose-600">{error}</p>}
      {!error && helperText && <p className="text-xs text-slate-500">{helperText}</p>}
    </div>
  );
}
