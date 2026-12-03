import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { OrderLifecycleShowcase } from "@/components/landing/OrderLifecycleShowcase";
import { ServiceCover } from "@/components/services/ServiceCover";
import { ServiceTrustStrip } from "@/components/services/ServiceTrustStrip";
import { Button } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";

const serviceShowcase = [
  {
    category: "Home Cleaning",
    title: "Deep Home & Office Cleaning",
    summary:
      "Top-to-bottom home cleaning, kitchen and bathroom sanitization, and office desk disinfection.",
    featured: true,
  },
  {
    category: "Plumbing",
    title: "Pipe Repair & Water Heater Service",
    summary:
      "Leak diagnostics, faucet and drainage repair, sediment flush, and pressure valve checks.",
    featured: true,
  },
  {
    category: "Electrical",
    title: "Panel & Home Safety Audit",
    summary:
      "Circuit breaker inspection, grounding verification, and outlet load safety testing.",
    featured: false,
  },
  {
    category: "IT Support",
    title: "Wi-Fi Mesh & Laptop Tune-Up",
    summary:
      "Router placement, firewall hardening, SSD health checks, and malware cleanup.",
    featured: false,
  },
  {
    category: "HVAC",
    title: "AC Servicing & Filter Cleaning",
    summary:
      "Coil cleaning, refrigerant pressure inspection, and seasonal airflow optimization.",
    featured: false,
  },
];

const steps = [
  {
    number: "01",
    title: "Choose a service",
    detail: "Search and filter services by category, availability, or price.",
  },
  {
    number: "02",
    title: "Pick an open time",
    detail: "Once you reserve a time slot, nobody else can book that same slot.",
  },
  {
    number: "03",
    title: "Follow your order",
    detail: "Check progress from Pending and Confirmed all the way to Completed.",
  },
];

export function LandingPage() {
  const { user, isAuthenticated } = useAuth();
  const dashboardPath = user?.role === "ADMIN" ? "/admin" : "/dashboard";

  return (
    <div>
      <section className="mx-auto max-w-6xl px-4 pt-7 pb-12 sm:px-6 sm:pt-9 sm:pb-14 lg:px-8">
        <div className="mx-auto max-w-2xl text-center space-y-3">
          <p className="font-mono-code text-[11px] font-medium uppercase tracking-[0.16em] text-[#0F766E]">
            Service Booking &amp; Order Management
          </p>

          <h1 className="font-display text-3xl leading-[1.08] tracking-tight text-[#141413] sm:text-4xl lg:text-[42px]">
            Schedule services. Track every order.
          </h1>

          <p className="mx-auto max-w-lg text-sm sm:text-[15px] leading-relaxed text-[#57564F]">
            Customers pick an open time slot with upfront pricing. Admins manage services and guide every order from request to completion.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {isAuthenticated ? (
              <>
                <Link to={dashboardPath}>
                  <Button variant="secondary" size="md">
                    Open Dashboard
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
                <Link to="/services">
                  <Button variant="outline" size="md">
                    Browse Services
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link to="/register">
                  <Button variant="secondary" size="md">
                    Create account
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="outline" size="md">
                    Sign in
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="mt-6 sm:mt-8">
          <OrderLifecycleShowcase />
        </div>
      </section>

      <section id="services-preview" className="border-t border-[#E4E2DC] bg-[#FAF9F5]/60">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 space-y-7">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <p className="font-mono-code text-xs font-medium uppercase tracking-[0.14em] text-[#0F766E]">
                01 / Service Catalog
              </p>
              <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#141413]">
                Services ready to book
              </h2>
              <p className="text-sm sm:text-[15px] text-[#57564F]">
                Every listing shows upfront pricing, estimated duration, and live availability.
              </p>
            </div>
            <Link to={isAuthenticated ? "/services" : "/login"} className="shrink-0">
              <Button variant="outline" size="md">
                {isAuthenticated ? "View live catalog" : "Sign in to browse catalog"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>

          <ServiceTrustStrip />

          <div className="grid grid-cols-1 gap-5 md:grid-cols-6">
            {serviceShowcase.map((item) => (
              <Link
                key={item.category}
                to={isAuthenticated ? "/services" : "/register"}
                className={`group overflow-hidden rounded-xl border border-[#E4E2DC] bg-white hover:border-[#C8C5BC] transition-colors flex flex-col ${
                  item.featured ? "md:col-span-3" : "md:col-span-2"
                }`}
              >
                <div className="relative">
                  <ServiceCover
                    category={item.category}
                    name={item.title}
                    className={item.featured ? "h-52 w-full" : "h-44 w-full"}
                  />
                  <span className="absolute top-3 left-3 rounded-md bg-white/95 backdrop-blur-xs px-2.5 py-1 text-xs font-semibold text-[#141413]">
                    {item.category}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="text-base sm:text-[17px] font-semibold text-[#141413] group-hover:text-[#0F766E] transition-colors">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#57564F]">{item.summary}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] pt-1">
                    {isAuthenticated ? "See price & open slots" : "Create account to book"}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="what-it-does" className="border-t border-[#E4E2DC]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 space-y-7">
          <div className="space-y-1.5 max-w-2xl">
            <p className="font-mono-code text-xs font-medium uppercase tracking-[0.14em] text-[#0F766E]">
              02 / Accounts &amp; Access
            </p>
            <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#141413]">
              Built for customers and admins
            </h2>
            <p className="text-sm sm:text-[15px] text-[#57564F]">
              Customers book and manage their own orders while admins run the service catalog and schedule.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="overflow-hidden rounded-xl border border-[#E4E2DC] bg-white">
              <div className="flex items-center justify-between border-b border-[#E4E2DC] bg-[#FAF9F5] px-6 py-4">
                <span className="text-base font-semibold text-[#141413]">Customer Workspace</span>
                <span className="rounded-full bg-[#F0FDFA] px-2.5 py-0.5 font-mono-code text-[11px] font-medium uppercase tracking-wider text-[#0F766E] ring-1 ring-inset ring-[#0F766E]/20">
                  CUSTOMER
                </span>
              </div>
              <ul className="divide-y divide-[#F0EFEA] text-sm text-[#57564F]">
                <li className="px-6 py-3.5">
                  Browse active services by category, price range, and availability.
                </li>
                <li className="px-6 py-3.5">
                  Choose a future date and time with notes and a guaranteed upfront price.
                </li>
                <li className="px-6 py-3.5">
                  Check booking history and cancel anytime before work begins.
                </li>
              </ul>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#E4E2DC] bg-white">
              <div className="flex items-center justify-between border-b border-[#E4E2DC] bg-[#FAF9F5] px-6 py-4">
                <span className="text-base font-semibold text-[#141413]">Admin Workspace</span>
                <span className="rounded-full bg-[#141413] px-2.5 py-0.5 font-mono-code text-[11px] font-medium uppercase tracking-wider text-white">
                  ADMIN
                </span>
              </div>
              <ul className="divide-y divide-[#F0EFEA] text-sm text-[#57564F]">
                <li className="px-6 py-3.5">
                  Add, update, pause, or retire services while keeping past orders intact.
                </li>
                <li className="px-6 py-3.5">
                  Filter all customer bookings by status, date range, and booking date.
                </li>
                <li className="px-6 py-3.5">
                  Confirm, start, or complete orders and view registered accounts.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="border-t border-[#E4E2DC] bg-[#FAF9F5]/60">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 space-y-8">
          <div className="space-y-1.5 max-w-2xl">
            <p className="font-mono-code text-xs font-medium uppercase tracking-[0.14em] text-[#0F766E]">
              03 / How It Works
            </p>
            <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#141413]">
              How a booking moves
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {steps.map((step) => (
              <div
                key={step.number}
                className="rounded-xl border border-[#E4E2DC] bg-white p-6 space-y-3"
              >
                <span className="inline-flex items-center justify-center rounded-md bg-[#F0FDFA] px-2.5 py-1 font-mono-code text-xs font-semibold text-[#0F766E]">
                  {step.number}
                </span>
                <h3 className="text-base font-semibold text-[#141413]">{step.title}</h3>
                <p className="text-sm leading-relaxed text-[#57564F]">{step.detail}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl bg-[#141413] px-6 py-6 sm:px-8 text-white">
            <div>
              <h3 className="text-lg font-semibold">Ready to schedule a service?</h3>
              <p className="mt-1 text-sm text-[#B5B2A8]">
                Sign in or create a customer account to view prices and book an open time slot.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {isAuthenticated ? (
                <Link to={dashboardPath}>
                  <Button className="bg-white text-[#141413] hover:bg-[#F3F1EC]">
                    Open Dashboard
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/register">
                    <Button className="bg-white text-[#141413] hover:bg-[#F3F1EC]">
                      Create account
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button
                      variant="outline"
                      className="border-white/25 bg-transparent text-white hover:bg-white/10"
                    >
                      Sign in
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
