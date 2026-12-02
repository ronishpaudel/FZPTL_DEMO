import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { AuthProvider } from "@/context/AuthContext";
import { AdminBookingsPage } from "@/pages/admin/AdminBookingsPage";
import { AdminDashboardPage } from "@/pages/admin/AdminDashboardPage";
import { AdminServicesPage } from "@/pages/admin/AdminServicesPage";
import { LoginPage } from "@/pages/auth/LoginPage";
import { RegisterPage } from "@/pages/auth/RegisterPage";
import { CreateBookingPage } from "@/pages/customer/CreateBookingPage";
import { CustomerDashboardPage } from "@/pages/customer/CustomerDashboardPage";
import { MyBookingsPage } from "@/pages/customer/MyBookingsPage";
import { ServiceDetailPage } from "@/pages/customer/ServiceDetailPage";
import { ServicesPage } from "@/pages/customer/ServicesPage";
import { LandingPage } from "@/pages/LandingPage";
import { NotFoundPage } from "@/pages/PlaceholderPage";
import { ProtectedRoute, PublicOnlyRoute } from "@/routes/ProtectedRoute";

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["CUSTOMER", "ADMIN"]} />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<CustomerDashboardPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/services/:id" element={<ServiceDetailPage />} />
              <Route path="/bookings/new" element={<CreateBookingPage />} />
              <Route path="/bookings" element={<MyBookingsPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
            <Route element={<AppLayout />}>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/services" element={<AdminServicesPage />} />
              <Route path="/admin/bookings" element={<AdminBookingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
