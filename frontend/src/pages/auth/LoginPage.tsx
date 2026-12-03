import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Alert, Button, Card, CardContent, Input } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { ApiClientError, getApiErrorMessage, getApiFieldErrors } from "@/lib/api";

interface LocationState {
  from?: { pathname: string };
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState | null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): boolean => {
    const nextErrors: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!password) {
      nextErrors.password = "Password is required.";
    }
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setApiError(null);
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      const defaultRoute = user.role === "ADMIN" ? "/admin" : "/dashboard";
      const fromPath = state?.from?.pathname;
      const target = fromPath && fromPath !== "/login" ? fromPath : defaultRoute;
      navigate(target, { replace: true });
    } catch (err) {
      const serverFieldErrors = getApiFieldErrors(err);
      if (Object.keys(serverFieldErrors).length > 0) {
        setFieldErrors({
          email: serverFieldErrors.email,
          password: serverFieldErrors.password,
        });
      }
      setApiError(
        err instanceof ApiClientError
          ? getApiErrorMessage(err, "Unable to sign in.")
          : "Unable to reach the server. Check that the backend is running.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const fillDemoCredentials = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setFieldErrors({});
    setApiError(null);
  };

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl tracking-tight text-[#141413]">Sign in</h1>
          <p className="text-sm text-[#57564F]">
            Access your bookings or manage service orders.
          </p>
        </div>

        <Card>
          <CardContent className="pt-6 space-y-5">
            {apiError && <Alert variant="error" message={apiError} />}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <Input
                label="Email Address"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }}
                error={fieldErrors.email}
                required
              />

              <Input
                label="Password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                error={fieldErrors.password}
                required
              />

              <Button type="submit" className="w-full" isLoading={isSubmitting}>
                Sign In
              </Button>
            </form>

            <div className="border-t border-[#E4E2DC] pt-4 space-y-2">
              <p className="text-xs font-medium text-[#57564F]">
                Seeded test accounts
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fillDemoCredentials("customer@fzptl.com", "Customer@12345")}
                >
                  Customer Demo
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fillDemoCredentials("admin@fzptl.com", "Admin@12345")}
                >
                  Admin Demo
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <p className="text-sm text-[#57564F]">
          New customer?{" "}
          <Link to="/register" className="font-semibold text-[#0F766E] hover:text-[#115E59]">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
