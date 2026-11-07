import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ROUTE_TITLES = {
  '/': 'Overview',
  '/exercises': 'Exercise Codex',
  '/nutrition': 'Nutrition & Fuel',
  '/guild': 'Community',
  '/coach': 'AI Coach',
  '/achievements': 'Milestones',
  '/templates': 'Routines',
  '/history': 'History',
};

export default function TopAppBar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  // Determine current title based on path
  const currentTitle = ROUTE_TITLES[location.pathname] || 'ASCEND';
  const initial = user?.username ? user.username.charAt(0).toUpperCase() : 'A';

  return (
    <header className="sticky top-0 left-0 right-0 z-30 w-full bg-white/95 backdrop-blur-md border-b border-neutral-200/80 shadow-sm safe-top">
      <div className="flex items-center justify-between h-14 px-4">
        {/* Sign Out Button */}
        <button
          onClick={logout}
          aria-label="Sign Out"
          title="Sign Out"
          className="w-10 h-10 -ml-1 rounded-full flex items-center justify-center text-neutral-500 hover:text-neutral-800 hover:bg-neutral-100 transition-colors active:scale-95"
        >
          <span className="material-symbols-outlined text-[20px]">logout</span>
        </button>

        {/* Dynamic Page Title */}
        <h1 className="text-base font-semibold text-neutral-900 tracking-tight select-none">
          {currentTitle}
        </h1>

        {/* Profile Avatar / Community Link */}
        <NavLink
          to="/guild"
          aria-label="Athlete Profile and Community"
          title="Community & Profile"
          className="w-10 h-10 -mr-1 flex items-center justify-center rounded-full hover:opacity-90 active:scale-95 transition-transform"
        >
          <div className="w-8 h-8 rounded-full bg-[#1B4D3E] text-white flex items-center justify-center text-xs font-bold tracking-wider shadow-sm">
            {initial}
          </div>
        </NavLink>
      </div>
    </header>
  );
}

