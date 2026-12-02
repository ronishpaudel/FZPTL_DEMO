import { Link } from "react-router-dom";
import { Button, Card, CardContent } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";

export function PlaceholderPage({
  title,
  part,
  description,
}: {
  title: string;
  part: string;
  description: string;
}) {
  const { user } = useAuth();
  const home = user?.role === "ADMIN" ? "/admin" : "/dashboard";

  return (
    <Card>
      <CardContent className="py-12 text-center space-y-4">
        <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          Scheduled for {part}
        </span>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="mx-auto max-w-md text-sm text-slate-600">{description}</p>
        <div className="pt-2">
          <Link to={home}>
            <Button variant="outline">Back to Home</Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export function NotFoundPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="text-center space-y-4">
        <p className="text-sm font-semibold text-indigo-600">404</p>
        <h1 className="text-3xl font-bold text-slate-900">Page not found</h1>
        <p className="text-sm text-slate-600">The route you requested does not exist.</p>
        <Link to="/" className="inline-block">
          <Button>Go Home</Button>
        </Link>
      </div>
    </main>
  );
}
