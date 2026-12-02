import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { AuthProvider } from "@/context/AuthContext";
import { LoginPage } from "@/pages/auth/LoginPage";
import { RegisterPage } from "@/pages/auth/RegisterPage";
import { NotFoundPage, PlaceholderPage } from "@/pages/PlaceholderPage";
import { HomeRedirect, ProtectedRoute, PublicOnlyRoute } from "@/routes/ProtectedRoute";

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />

          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["CUSTOMER", "ADMIN"]} />}>
            <Route element={<AppLayout />}>
              <Route
                path="/dashboard"
                element={
                  <PlaceholderPage
                    title="Customer Dashboard"
                    part="Part 3B"
                    description="Upcoming bookings summary, status counts, and quick actions will live here."
                  />
                }
              />
              <Route
                path="/services"
                element={
                  <PlaceholderPage
                    title="Service Catalog"
                    part="Part 2B"
                    description="Searchable, filterable, paginated service catalog will live here."
                  />
                }
              />
              <Route
                path="/services/:id"
                element={
                  <PlaceholderPage
                    title="Service Details"
                    part="Part 2B"
                    description="Detailed service overview and booking CTA will live here."
                  />
                }
              />
              <Route
                path="/bookings/new"
                element={
                  <PlaceholderPage
                    title="Create Booking"
                    part="Part 3B"
                    description="Date/time slot picker and booking form will live here."
                  />
                }
              />
              <Route
                path="/bookings"
                element={
                  <PlaceholderPage
                    title="My Bookings"
                    part="Part 3B"
                    description="Personal booking history, details, and cancellation will live here."
                  />
                }
              />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
            <Route element={<AppLayout />}>
              <Route
                path="/admin"
                element={
                  <PlaceholderPage
                    title="Admin Dashboard"
                    part="Part 3B"
                    description="Admin KPIs, booking overview, and user summary will live here."
                  />
                }
              />
              <Route
                path="/admin/services"
                element={
                  <PlaceholderPage
                    title="Admin Service Management"
                    part="Part 2B"
                    description="Create, update, toggle availability, and deactivate services here."
                  />
                }
              />
              <Route
                path="/admin/bookings"
                element={
                  <PlaceholderPage
                    title="Admin Booking Management"
                    part="Part 3B"
                    description="Filter all bookings and transition booking statuses here."
                  />
                }
              />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
