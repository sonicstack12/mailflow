import { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import AdminRoute from "@/components/auth/AdminRoute";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import AdminLayout from "./components/layout/AdminLayout";
import { Loader2 } from "lucide-react";

const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminSubscriptions = lazy(() => import("./pages/admin/AdminSubscriptions"));
const AdminEarlyBird = lazy(() => import("./pages/admin/AdminEarlyBird"));
const AdminAnalytics = lazy(() => import("./pages/admin/AdminAnalytics"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminFeatureGates = lazy(() => import("./pages/admin/AdminFeatureGates"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

const PageFallback = () => (
  <div className="flex items-center justify-center py-16">
    <Loader2 className="w-7 h-7 animate-spin text-yellow-500" />
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/admin" replace />} />
            <Route path="/login" element={<Login />} />

            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminLayout />
                </AdminRoute>
              }
            >
              <Route
                index
                element={
                  <Suspense fallback={<PageFallback />}>
                    <AdminDashboard />
                  </Suspense>
                }
              />
              <Route
                path="users"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <AdminUsers />
                  </Suspense>
                }
              />
              <Route
                path="subscriptions"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <AdminSubscriptions />
                  </Suspense>
                }
              />
              <Route
                path="early-bird"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <AdminEarlyBird />
                  </Suspense>
                }
              />
              <Route
                path="feature-access"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <AdminFeatureGates />
                  </Suspense>
                }
              />
              <Route
                path="analytics"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <AdminAnalytics />
                  </Suspense>
                }
              />
              <Route
                path="settings"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <AdminSettings />
                  </Suspense>
                }
              />
              <Route path="*" element={<NotFound />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
