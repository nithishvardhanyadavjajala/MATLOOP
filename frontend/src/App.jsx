import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';

import Home from './pages/Home';
import Marketplace from './pages/Marketplace';
import HowItWorks from './pages/HowItWorks';
import Businesses from './pages/Businesses';
import About from './pages/About';
import Login from './pages/Login';
import Register from './pages/Register';
import VerifyEmailPage from './pages/VerifyEmailPage';
import MaterialDetailsPage from './pages/MaterialDetailsPage';
import SupplierDashboard from './pages/SupplierDashboard';
import BuyerDashboard from './pages/BuyerDashboard';
import VerifierWorkspacePage from './pages/VerifierWorkspacePage';
import AddMaterialPage from './pages/AddMaterialPage';
import ManageListingsPage from './pages/ManageListingsPage';
import RequestsNegotiationPage from './pages/RequestsNegotiationPage';
import DirectExchangesPage from './pages/DirectExchangesPage';
import ExchangeManagementPage from './pages/ExchangeManagementPage';
import ReportsAnalyticsPage from './pages/ReportsAnalyticsPage';
import ProfilePage from './pages/ProfilePage';
import NotificationsPage from './pages/NotificationsPage';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* PUBLIC MARKETING & ONBOARDING ROUTES */}
              <Route path="/" element={<Home />} />
              <Route path="/how-it-works" element={<HowItWorks />} />
              <Route path="/businesses" element={<Businesses />} />
              <Route path="/about" element={<About />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />

              {/* AUTHENTICATED MARKETPLACE */}
              <Route
                path="/marketplace"
                element={
                  <ProtectedRoute>
                    <Marketplace />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/materials"
                element={
                  <ProtectedRoute>
                    <Navigate to="/marketplace" replace />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/materials/:id"
                element={
                  <ProtectedRoute>
                    <MaterialDetailsPage />
                  </ProtectedRoute>
                }
              />

              {/* BUSINESS ORGANIZATION WORKSPACES */}
              <Route
                path="/dashboard/supplier"
                element={
                  <ProtectedRoute roles={['SUPPLIER']}>
                    <SupplierDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/buyer"
                element={
                  <ProtectedRoute roles={['BUYER']}>
                    <BuyerDashboard />
                  </ProtectedRoute>
                }
              />

              {/* UNIFIED VERIFIER WORKSPACE + LEGACY ROUTE CONSOLIDATION */}
              <Route
                path="/verifier/workspace"
                element={
                  <ProtectedRoute roles={['NETWORK_VERIFIER']}>
                    <VerifierWorkspacePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/verifier"
                element={
                  <ProtectedRoute roles={['NETWORK_VERIFIER']}>
                    <Navigate to="/verifier/workspace" replace />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/verifier/health"
                element={
                  <ProtectedRoute roles={['NETWORK_VERIFIER']}>
                    <Navigate to="/verifier/workspace?tab=health" replace />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/verifier/audit"
                element={
                  <ProtectedRoute roles={['NETWORK_VERIFIER']}>
                    <Navigate to="/verifier/workspace?tab=audit" replace />
                  </ProtectedRoute>
                }
              />

              {/* OPERATIONAL WORKFLOWS */}
              <Route
                path="/materials/new"
                element={
                  <ProtectedRoute roles={['SUPPLIER']}>
                    <AddMaterialPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/materials/:id/edit"
                element={
                  <ProtectedRoute roles={['SUPPLIER']}>
                    <AddMaterialPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/listings/manage"
                element={
                  <ProtectedRoute roles={['SUPPLIER']}>
                    <ManageListingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/requests"
                element={
                  <ProtectedRoute roles={['SUPPLIER', 'BUYER']}>
                    <RequestsNegotiationPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/direct-exchanges"
                element={
                  <ProtectedRoute roles={['SUPPLIER', 'BUYER']}>
                    <DirectExchangesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/exchanges"
                element={
                  <ProtectedRoute>
                    <ExchangeManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reports"
                element={
                  <ProtectedRoute>
                    <ReportsAnalyticsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/notifications"
                element={
                  <ProtectedRoute>
                    <NotificationsPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
