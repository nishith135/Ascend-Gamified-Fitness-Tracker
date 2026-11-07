import React from 'react';
import { NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: 'dashboard', end: true },
  { to: '/exercises', label: 'Exercises', icon: 'fitness_center', end: false },
  { to: '/nutrition', label: 'Nutrition', icon: 'water_drop', end: false },
  { to: '/guild', label: 'Community', icon: 'groups', end: false },
  { to: '/coach', label: 'Coach', icon: 'psychology', end: false },
  { to: '/achievements', label: 'Milestones', icon: 'military_tech', end: false },
];

export default function BottomNavBar() {
  return (
    <nav
      aria-label="Primary Navigation"
      className="sticky bottom-0 left-0 right-0 z-30 w-full bg-white/95 backdrop-blur-md border-t border-neutral-200/80 shadow-[0_-2px_10px_rgba(0,0,0,0.03)] safe-bottom"
    >
      <div className="flex items-center justify-around h-14 px-1">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            aria-label={item.label}
            title={item.label}
            className={({ isActive }) => `
              flex-1 flex flex-col items-center justify-center py-1 px-0.5 min-w-0 min-h-[44px]
              rounded-lg transition-all duration-150 select-none
              ${isActive ? 'text-[#1B4D3E] font-semibold' : 'text-neutral-400 hover:text-neutral-600'}
            `}
          >
            {({ isActive }) => (
              <>
                <span
                  className="material-symbols-outlined text-[20px] transition-transform duration-150"
                  style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}
                >
                  {item.icon}
                </span>
                <span className="text-[10px] tracking-tight truncate max-w-full text-center leading-none mt-1">
                  {item.label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

