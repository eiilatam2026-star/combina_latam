import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { AppLayout } from './layouts/AppLayout';
import { AdminPanelPage } from './pages/AdminPanelPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { RegisterPatientPage } from './pages/RegisterPatientPage';
import { WelcomePage } from './pages/WelcomePage';

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, authorized, isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin h-8 w-8 border-4 border-cyan-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!user || !authorized || !isAdmin) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AppLayout />}>
            <Route index element={<WelcomePage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="auth" element={<AuthPage />} />
            <Route path="privacy" element={<PrivacyPage />} />
            <Route path="register" element={<RegisterPatientPage />} />
            <Route path="records" element={<Navigate to="/register" replace />} />
            <Route path="admin" element={<AdminRoute><AdminPanelPage /></AdminRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
