import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SystemNotificationProvider } from './context/SystemNotificationContext';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import AppLayout from './components/layout/AppLayout';
import SystemToastContainer from './components/SystemToastContainer';
import LevelUpOverlay from './components/LevelUpOverlay';
import RankUpOverlay from './components/RankUpOverlay';
import AchievementPopup from './components/AchievementPopup';
import './index.css';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-dvh bg-app-canvas">
        <div className="w-8 h-8 border-3 border-[#1B4D3E] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-dvh bg-app-canvas">
        <div className="w-8 h-8 border-3 border-[#1B4D3E] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="w-full max-w-[430px] mx-auto min-h-dvh bg-white shadow-phone-frame border-x border-neutral-200/80 flex flex-col justify-center px-4 py-8">
      {children}
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SystemNotificationProvider>
          {/* Global gamification overlays */}
          <SystemToastContainer />
          <LevelUpOverlay />
          <RankUpOverlay />
          <AchievementPopup />
          <Routes>
            <Route
              path="/login"
              element={<PublicRoute><LoginPage /></PublicRoute>}
            />
            <Route
              path="/register"
              element={<PublicRoute><RegisterPage /></PublicRoute>}
            />
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            />
          </Routes>
        </SystemNotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
