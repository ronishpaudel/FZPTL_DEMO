import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Alert, Button, Card, CardContent, Input } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { ApiClientError, getApiErrorMessage, getApiFieldErrors } from "@/lib/api";

interface RegisterErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<RegisterErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): boolean => {
    const errors: RegisterErrors = {};
    if (fullName.trim().length < 2) {
      errors.fullName = "Full name must be at least 2 characters.";
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Enter a valid email address.";
    }
    if (password.length < 8) {
      errors.password = "Password must be at least 8 characters.";
    }
    if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setApiError(null);
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
      });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      const serverFieldErrors = getApiFieldErrors(err);
      if (Object.keys(serverFieldErrors).length > 0) {
        setFieldErrors({
          fullName: serverFieldErrors.full_name,
          email: serverFieldErrors.email,
          password: serverFieldErrors.password,
        });
      }
      setApiError(
        err instanceof ApiClientError
          ? getApiErrorMessage(err, "Registration failed.")
          : "Unable to reach the server. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl tracking-tight text-[#141413]">
            Create customer account
          </h1>
          <p className="text-sm text-[#57564F]">
            Register to browse services and manage your bookings.
          </p>
        </div>

        <Card>
          <CardContent className="pt-6 space-y-5">
            {apiError && <Alert variant="error" message={apiError} />}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <Input
                label="Full Name"
                type="text"
                autoComplete="name"
                placeholder="Jane Doe"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (fieldErrors.fullName) {
                    setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                  }
                }}
                error={fieldErrors.fullName}
                required
              />

              <Input
                label="Email Address"
                type="email"
                autoComplete="email"
                placeholder="jane@example.com"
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
                autoComplete="new-password"
                placeholder="Minimum 8 characters"
                helperText="Use at least 8 characters."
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

              <Input
                label="Confirm Password"
                type="password"
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (fieldErrors.confirmPassword) {
                    setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                  }
                }}
                error={fieldErrors.confirmPassword}
                required
              />

              <Button type="submit" className="w-full" isLoading={isSubmitting}>
                Create Account
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-sm text-[#57564F]">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-[#0F766E] hover:text-[#115E59]">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
