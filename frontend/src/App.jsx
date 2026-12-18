import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import Home from './pages/Home';
import Marketplace from './pages/Marketplace';
import HowItWorks from './pages/HowItWorks';
import Businesses from './pages/Businesses';
import About from './pages/About';
import Login from './pages/Login';
import Register from './pages/Register';
import MaterialDetailsPage from './pages/MaterialDetailsPage';
import SupplierDashboard from './pages/SupplierDashboard';
import BuyerDashboard from './pages/BuyerDashboard';
import VerifierDashboard from './pages/VerifierDashboard';
import AddMaterialPage from './pages/AddMaterialPage';
import ManageListingsPage from './pages/ManageListingsPage';
import RequestsNegotiationPage from './pages/RequestsNegotiationPage';
import ExchangeManagementPage from './pages/ExchangeManagementPage';
import ReportsAnalyticsPage from './pages/ReportsAnalyticsPage';
import ProfilePage from './pages/ProfilePage';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* 5 Primary Public MATLOOP Pages */}
            <Route path="/" element={<Home />} />
            <Route path="/marketplace" element={<Marketplace />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/businesses" element={<Businesses />} />
            <Route path="/about" element={<About />} />

            {/* Alias + Material Details */}
            <Route path="/materials" element={<Marketplace />} />
            <Route path="/materials/:id" element={<MaterialDetailsPage />} />

            {/* Authentication */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Role-Specific Application Dashboards */}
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
            <Route
              path="/dashboard/verifier"
              element={
                <ProtectedRoute roles={['NETWORK_VERIFIER']}>
                  <VerifierDashboard />
                </ProtectedRoute>
              }
            />

            {/* Operational Workflows */}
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
                <ProtectedRoute>
                  <RequestsNegotiationPage />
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

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}
