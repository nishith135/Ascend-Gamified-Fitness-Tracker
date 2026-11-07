import React from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import TopAppBar from './TopAppBar';
import BottomNavBar from './BottomNavBar';
import DashboardPage from '../../pages/DashboardPage';
import ExerciseLibraryPage from '../../pages/ExerciseLibraryPage';
import TemplatesPage from '../../pages/TemplatesPage';
import ActiveWorkoutPage from '../../pages/ActiveWorkoutPage';
import HistoryPage from '../../pages/HistoryPage';
import AchievementsPage from '../../pages/AchievementsPage';
import CoachPage from '../../pages/CoachPage';
import NutritionPage from '../../pages/NutritionPage';
import SocialPage from '../../pages/SocialPage';

export default function AppLayout() {
  const location = useLocation();
  const isWorkoutActive = location.pathname === '/workout';

  return (
    <div className="w-full max-w-[430px] mx-auto h-dvh bg-app-canvas shadow-phone-frame border-x border-neutral-200/80 flex flex-col relative overflow-hidden text-neutral-800">
      {/* Dynamic Header (suppressed during active workout) */}
      {!isWorkoutActive && <TopAppBar />}

      {/* Main Scrollable Content Area */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-3 space-y-4">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/exercises" element={<ExerciseLibraryPage />} />
          <Route path="/templates" element={<TemplatesPage />} />
          <Route path="/workout" element={<ActiveWorkoutPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/achievements" element={<AchievementsPage />} />
          <Route path="/coach" element={<CoachPage />} />
          <Route path="/nutrition" element={<NutritionPage />} />
          <Route path="/guild" element={<SocialPage />} />
        </Routes>
      </main>

      {/* Persistent Bottom Navigation (suppressed during active workout) */}
      {!isWorkoutActive && <BottomNavBar />}
    </div>
  );
}

