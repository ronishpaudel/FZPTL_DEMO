import { useEffect, useState } from "react";
import { StatusBadge } from "@/components/ui";
import type { BookingStatus } from "@/types";

interface LifecycleRule {
  status: BookingStatus;
  note: string;
  actor: string;
  cancelRule: string;
  nextStates: string;
}

const lifecycleRows: LifecycleRule[] = [
  {
    status: "PENDING",
    note: "Submitted by the customer for an open time slot",
    actor: "Customer books",
    cancelRule: "Yes, anytime",
    nextStates: "Confirmed or Cancelled",
  },
  {
    status: "CONFIRMED",
    note: "Confirmed by the team; customer can still cancel",
    actor: "Admin confirms",
    cancelRule: "Yes, before work starts",
    nextStates: "In Progress or Cancelled",
  },
  {
    status: "IN_PROGRESS",
    note: "Service is underway; cancellation is closed",
    actor: "Admin starts service",
    cancelRule: "No, work started",
    nextStates: "Completed",
  },
  {
    status: "COMPLETED",
    note: "Service finished at the agreed booking price",
    actor: "Admin marks done",
    cancelRule: "Order finished",
    nextStates: "Done",
  },
  {
    status: "CANCELLED",
    note: "Time slot opens right away for other customers",
    actor: "Customer or Admin",
    cancelRule: "Order cancelled",
    nextStates: "Closed",
  },
];

const mainTrackStatuses: BookingStatus[] = ["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED"];

export function OrderLifecycleShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!isPlaying) return;
    const intervalId = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % lifecycleRows.length);
    }, 2800);
    return () => window.clearInterval(intervalId);
  }, [isPlaying]);

  const activeRule = lifecycleRows[activeIndex];
  const mainTrackIndex = mainTrackStatuses.indexOf(activeRule.status);
  const isCancelled = activeRule.status === "CANCELLED";

  const handleSelect = (index: number) => {
    setActiveIndex(index);
  };

  return (
    <div
      id="lifecycle"
      className="mx-auto max-w-4xl overflow-hidden rounded-xl border border-[#E4E2DC] bg-white shadow-[0_18px_48px_-26px_rgba(20,20,19,0.18)]"
    >
      <div className="flex flex-col sm:flex-row">
        <aside
          className="flex sm:w-12 shrink-0 flex-row sm:flex-col items-center justify-between sm:justify-start gap-1.5 border-b sm:border-b-0 sm:border-r border-[#E4E2DC] bg-[#FAF9F5] px-3 py-2.5 sm:px-0 sm:py-3"
          aria-label="Booking progress stages"
        >
          <span className="font-mono-code text-[10px] font-semibold tracking-wider text-[#141413] select-none">
            FZPTL
          </span>

          <div className="hidden sm:block my-0.5 h-px w-5 bg-[#E4E2DC]" />

          <div className="flex flex-row sm:flex-col items-center gap-1">
            {lifecycleRows.map((row, index) => {
              const isSelected = index === activeIndex;
              return (
                <button
                  key={row.status}
                  type="button"
                  onClick={() => handleSelect(index)}
                  title={row.status}
                  aria-label={`Inspect ${row.status} status`}
                  aria-pressed={isSelected}
                  className={`flex h-7 w-7 items-center justify-center rounded-md font-mono-code text-[11px] font-medium transition-colors ${
                    isSelected
                      ? "bg-[#0F766E] text-white"
                      : "text-[#57564F] hover:bg-[#ECEAE3] hover:text-[#141413]"
                  }`}
                >
                  {String(index + 1).padStart(2, "0")}
                </button>
              );
            })}
          </div>
        </aside>

        <div className="flex flex-1 flex-col min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E2DC] bg-[#FAF9F5]/60 px-4 py-2.5 sm:px-5">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#57564F]">
                How Bookings Progress
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E2DC] bg-white px-2 py-0.5 font-mono-code text-[11px] text-[#57564F]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isPlaying ? "bg-[#0F766E] animate-pulse" : "bg-[#8A8880]"
                  }`}
                />
                {String(activeIndex + 1).padStart(2, "0")} / 0{lifecycleRows.length}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-[#0F766E]">Live Booking Flow</span>
              <button
                type="button"
                onClick={() => setIsPlaying((prev) => !prev)}
                className="inline-flex items-center rounded-md border border-[#E4E2DC] bg-white px-2.5 py-1 text-xs font-medium text-[#57564F] hover:bg-[#F3F1EC] hover:text-[#141413] transition-colors"
                aria-label={isPlaying ? "Pause booking preview" : "Play booking preview"}
              >
                {isPlaying ? "Pause" : "Play"}
              </button>
            </div>
          </div>

          <div className="border-b border-[#E4E2DC] bg-[#FAF9F5]/35 px-4 py-3.5 sm:px-5">
            <div className="rounded-xl border border-[#E4E2DC] bg-white p-3.5 sm:p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                  <span className="font-mono-code font-medium text-[#0F766E]">ORDER #402</span>
                  <span className="text-[#8A8880]">/</span>
                  <span className="text-[#141413] font-medium">Deep Home Cleaning</span>
                  <span className="text-[#8A8880]">/</span>
                  <span className="text-[#57564F]">Dec 4, 2:00 PM · Rs. 120.00</span>
                </div>

                <div key={`badge-${activeRule.status}`} className="animate-stage-enter">
                  <StatusBadge status={activeRule.status} />
                </div>
              </div>

              <div className="space-y-2">
                <div className="relative grid grid-cols-4 gap-2">
                  <div className="pointer-events-none absolute top-3 left-[12.5%] right-[12.5%] h-0.5 bg-[#E4E2DC]" />
                  <div
                    className="pointer-events-none absolute top-3 left-[12.5%] h-0.5 bg-[#0F766E] transition-all duration-500 ease-out"
                    style={{
                      width: isCancelled
                        ? "0%"
                        : `${(Math.max(mainTrackIndex, 0) / (mainTrackStatuses.length - 1)) * 75}%`,
                    }}
                  />

                  {mainTrackStatuses.map((stepStatus, idx) => {
                    const stepRowIndex = lifecycleRows.findIndex((r) => r.status === stepStatus);
                    const isCurrent = activeRule.status === stepStatus;
                    const isReached = !isCancelled && mainTrackIndex >= idx;
                    return (
                      <button
                        key={stepStatus}
                        type="button"
                        onClick={() => handleSelect(stepRowIndex)}
                        className="relative z-10 flex flex-col items-center gap-1 text-center focus-visible:outline-none"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-mono-code transition-all duration-300 ${
                            isCurrent
                              ? "border-[#0F766E] bg-[#0F766E] text-white ring-4 ring-[#0F766E]/15 scale-105"
                              : isReached
                                ? "border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]"
                                : "border-[#D8D5CD] bg-white text-[#8A8880]"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span
                          className={`font-mono-code text-[10px] transition-colors ${
                            isCurrent
                              ? "font-semibold text-[#141413]"
                              : isReached
                                ? "text-[#0F766E]"
                                : "text-[#8A8880]"
                          }`}
                        >
                          {stepStatus}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-[#57564F]">
                    Your chosen time slot is held exclusively for your booking
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelect(4)}
                    className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
                      isCancelled
                        ? "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20"
                        : "text-[#57564F] hover:bg-[#F3F1EC]"
                    }`}
                  >
                    See Cancelled
                  </button>
                </div>
              </div>

              <div
                key={`panel-${activeRule.status}`}
                className="animate-stage-enter grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-lg border border-[#E4E2DC] bg-[#FAF9F5] px-3 py-2.5 text-xs"
              >
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#8A8880]">
                    Updated By
                  </span>
                  <p className="mt-0.5 font-medium text-[#141413]">{activeRule.actor}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#8A8880]">
                    Can Cancel?
                  </span>
                  <p className="mt-0.5 font-medium text-[#141413]">{activeRule.cancelRule}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#8A8880]">
                    Next Step
                  </span>
                  <p className="mt-0.5 font-medium text-[#0F766E]">{activeRule.nextStates}</p>
                </div>
              </div>
            </div>
          </div>

          <ul className="divide-y divide-[#F0EFEA] bg-white">
            {lifecycleRows.map((row, index) => {
              const isSelected = index === activeIndex;
              return (
                <li key={row.status} className="relative">
                  <button
                    type="button"
                    onClick={() => handleSelect(index)}
                    className={`flex w-full items-baseline justify-between gap-4 px-4 py-2.5 sm:px-5 text-left transition-colors ${
                      isSelected ? "bg-[#F0FDFA]/55" : "hover:bg-[#FAF9F5]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 shrink-0">
                      <span
                        className={`h-2 w-2 rounded-full transition-colors ${
                          isSelected
                            ? row.status === "CANCELLED"
                              ? "bg-rose-600"
                              : "bg-[#0F766E]"
                            : "bg-[#D8D5CD]"
                        }`}
                      />
                      <span
                        className={`font-mono-code text-xs font-medium ${
                          isSelected ? "text-[#141413]" : "text-[#57564F]"
                        }`}
                      >
                        {row.status}
                      </span>
                    </span>
                    <span
                      className={`text-right text-xs transition-colors ${
                        isSelected ? "text-[#141413] font-medium" : "text-[#57564F]"
                      }`}
                    >
                      {row.note}
                    </span>
                  </button>

                  {isSelected && isPlaying && (
                    <span
                      key={`progress-${row.status}-${activeIndex}`}
                      className="animate-step-progress pointer-events-none absolute bottom-0 left-0 right-0 h-0.5 bg-[#0F766E]"
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
