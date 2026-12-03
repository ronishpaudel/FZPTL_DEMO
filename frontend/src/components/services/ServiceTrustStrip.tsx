import { CalendarCheck, Lock, ShieldCheck } from "lucide-react";

const guarantees = [
  {
    icon: Lock,
    title: "Upfront fixed price",
    detail: "The price you confirm when booking stays the same through completion.",
  },
  {
    icon: CalendarCheck,
    title: "No double-bookings",
    detail: "Once you reserve a time slot, it is held exclusively for your order.",
  },
  {
    icon: ShieldCheck,
    title: "Free to cancel early",
    detail: "Cancel anytime while your booking is Pending or Confirmed.",
  },
];

export function ServiceTrustStrip() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {guarantees.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.title}
            className="flex items-start gap-3 rounded-xl border border-[#E4E2DC] bg-white px-4 py-3.5"
          >
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F0FDFA] text-[#0F766E]">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#141413]">{item.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#57564F]">{item.detail}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
