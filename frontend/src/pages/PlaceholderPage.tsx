import { Link } from "react-router-dom";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Button } from "@/components/ui";

export function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-[#141413]">
      <SiteHeader />
      <main className="flex-1 flex items-center justify-center px-4">
        <div className="text-center space-y-4">
          <p className="font-mono-code text-sm font-medium text-[#0F766E]">404</p>
          <h1 className="font-display text-3xl text-[#141413]">Page not found</h1>
          <p className="text-sm text-[#57564F]">The page you requested does not exist.</p>
          <Link to="/" className="inline-block">
            <Button>Back to Home</Button>
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
