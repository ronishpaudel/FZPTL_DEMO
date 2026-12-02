import { ArrowRight, Calendar, Check, Shield } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";

const lifecycleRows = [
  { status: "PENDING", note: "Created when customer submits a valid future slot" },
  { status: "CONFIRMED", note: "Approved by admin; customer may still cancel" },
  { status: "IN_PROGRESS", note: "Work underway; cancellation locked" },
  { status: "COMPLETED", note: "Finished and recorded at locked booking price" },
  { status: "CANCELLED", note: "Slot released immediately for new bookings" },
];

const steps = [
  {
    number: "01",
    title: "Browse active services",
    detail: "Search by keyword, category, availability, or price range.",
  },
  {
    number: "02",
    title: "Reserve an open time slot",
    detail: "Row-level database locks block overlapping bookings on the same service.",
  },
  {
    number: "03",
    title: "Track status updates",
    detail: "Customers view order history and admins advance valid workflow states.",
  },
];

export function LandingPage() {
  const { user, isAuthenticated } = useAuth();
  const dashboardPath = user?.role === "ADMIN" ? "/admin" : "/dashboard";

  return (
    <div className="divide-y divide-[#E4E2DC]">
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <p className="font-mono-code text-xs font-medium uppercase tracking-widest text-[#0F766E]">
              Service Booking &amp; Order Management
            </p>

            <h1 className="font-display text-4xl leading-[1.08] tracking-tight text-[#141413] sm:text-5xl lg:text-[56px]">
              Schedule services and track every order in one place.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#57564F]">
              Customers browse available services, pick a future time slot, and manage personal bookings. Administrators maintain the service catalog and control order statuses from pending to completion.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {isAuthenticated ? (
                <>
                  <Link to={dashboardPath}>
                    <Button size="lg">
                      Open Dashboard
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link to="/services">
                    <Button variant="outline" size="lg">
                      Browse Services
                    </Button>
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/register">
                    <Button size="lg">
                      Create Customer Account
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button variant="outline" size="lg">
                      Sign In
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-[#E4E2DC] bg-white p-6">
              <div className="flex items-center justify-between border-b border-[#E4E2DC] pb-3.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#57564F]">
                  Order Status Rules
                </span>
                <span className="font-mono-code text-xs text-[#0F766E]">UTC · RBAC</span>
              </div>

              <ul className="divide-y divide-[#F0EFEA] pt-1">
                {lifecycleRows.map((row) => (
                  <li key={row.status} className="flex items-baseline justify-between gap-4 py-3">
                    <span className="font-mono-code text-xs font-medium text-[#141413] shrink-0">
                      {row.status}
                    </span>
                    <span className="text-right text-xs text-[#57564F]">{row.note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section id="what-it-does" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-2xl">
          <h2 className="text-xl font-semibold tracking-tight text-[#141413]">
            Built around two clear roles
          </h2>
          <p className="mt-1.5 text-sm text-[#57564F]">
            Role-based access keeps customer self-service and administrative order control strictly separated.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-[#E4E2DC] bg-white p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[#141413]">
              <Calendar className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
              Customer Workspace
            </div>
            <ul className="space-y-2.5 text-sm text-[#57564F]">
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
                Search and filter active services by category, price, and availability.
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
                Create bookings with future date/time, service notes, and price snapshot.
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
                View personal booking history and cancel pending or confirmed orders.
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-[#E4E2DC] bg-white p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[#141413]">
              <Shield className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
              Admin Workspace
            </div>
            <ul className="space-y-2.5 text-sm text-[#57564F]">
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
                Create, edit, pause, or deactivate services without losing order history.
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
                Filter all customer bookings by status, scheduled date range, and order age.
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
                Advance bookings along valid transitions and inspect registered users.
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="mb-8 text-xl font-semibold tracking-tight text-[#141413]">
          How a booking moves through the system
        </h2>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {steps.map((step) => (
            <div key={step.number} className="border-t-2 border-[#141413] pt-4 space-y-2">
              <span className="font-mono-code text-xs font-medium text-[#0F766E]">
                {step.number}
              </span>
              <h3 className="text-base font-semibold text-[#141413]">{step.title}</h3>
              <p className="text-sm leading-relaxed text-[#57564F]">{step.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
