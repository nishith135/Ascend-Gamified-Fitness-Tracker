import React, { useState, useEffect } from 'react';
import api from '../services/api';

const RARITY_CONFIG = {
  common: {
    border: 'border-[#E9ECEF]',
    pill: 'bg-neutral-100 text-neutral-600 border-neutral-200',
    iconBg: 'bg-neutral-100 text-neutral-600',
    label: 'Common',
  },
  rare: {
    border: 'border-blue-200',
    pill: 'bg-blue-50 text-blue-700 border-blue-200',
    iconBg: 'bg-blue-50 text-blue-600',
    label: 'Rare',
  },
  epic: {
    border: 'border-purple-200',
    pill: 'bg-purple-50 text-purple-700 border-purple-200',
    iconBg: 'bg-purple-50 text-purple-600',
    label: 'Epic',
  },
  legendary: {
    border: 'border-amber-200',
    pill: 'bg-amber-50 text-amber-800 border-amber-200',
    iconBg: 'bg-amber-50 text-amber-600',
    label: 'Legendary',
  },
};

const RARITY_ORDER = { legendary: 0, epic: 1, rare: 2, common: 3 };

export default function AchievementsPage() {
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all' | 'unlocked' | 'locked' | rarity

  useEffect(() => {
    api
      .getAchievements()
      .then((data) => {
        const sorted = [...data].sort((a, b) => {
          if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
          return (RARITY_ORDER[a.rarity] ?? 4) - (RARITY_ORDER[b.rarity] ?? 4);
        });
        setAchievements(sorted);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const unlocked = achievements.filter((a) => a.unlocked).length;
  const total = achievements.length;

  const displayed = achievements.filter((a) => {
    if (filter === 'unlocked') return a.unlocked;
    if (filter === 'locked') return !a.unlocked;
    if (['common', 'rare', 'epic', 'legendary'].includes(filter)) return a.rarity === filter;
    return true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-[#1B4D3E] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const progressPct = total > 0 ? (unlocked / total) * 100 : 0;

  return (
    <div className="space-y-4 pb-6">
      {/* ── Collection Header ── */}
      <section className="app-card p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-[#1B4D3E]/10 flex items-center justify-center text-[#1B4D3E]">
            <span
              className="material-symbols-outlined text-2xl"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              military_tech
            </span>
          </div>
          <div>
            <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-wide">
              Titles & Achievements
            </h2>
            <p className="text-xs text-neutral-500 font-mono">
              {unlocked} / {total} unlocked
            </p>
          </div>
        </div>

        {/* Collection progress bar */}
        <div className="space-y-1.5">
          <div className="h-2 w-full bg-[#E9ECEF] rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-[#1B4D3E] transition-all duration-700 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] font-mono text-neutral-500">
            <span>Progress</span>
            <span className="font-bold text-neutral-900">{Math.round(progressPct)}%</span>
          </div>
        </div>
      </section>

      {/* ── Filter Chips ── */}
      <div className="flex gap-1.5 flex-wrap">
        {['all', 'unlocked', 'locked', 'legendary', 'epic', 'rare', 'common'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1 rounded-full text-xs font-semibold tracking-wider transition-colors border ${
              filter === f
                ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
                : 'bg-white border-[#CED4DA] text-neutral-600 hover:border-neutral-400'
            }`}
          >
            {f.toUpperCase()}
          </button>
        ))}
      </div>

      {/* ── Achievement Grid ── */}
      <div className="grid grid-cols-2 gap-3">
        {displayed.map((ach) => {
          const cfg = RARITY_CONFIG[ach.rarity] || RARITY_CONFIG.common;
          const isUnlocked = ach.unlocked;

          return (
            <div
              key={ach.key}
              className={`
                relative flex flex-col items-center text-center p-3.5 rounded-xl border bg-white
                ${cfg.border}
                ${isUnlocked ? 'shadow-sm' : 'opacity-40 grayscale'}
                transition-all duration-200
              `}
            >
              {/* Icon Container */}
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center mb-2.5 ${cfg.iconBg}`}
              >
                <span
                  className="material-symbols-outlined text-2xl"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  {ach.icon || 'star'}
                </span>
              </div>

              {/* Title */}
              <div
                className={`text-xs font-bold leading-tight mb-1 line-clamp-1 ${
                  isUnlocked ? 'text-neutral-900' : 'text-neutral-600'
                }`}
              >
                {ach.title}
              </div>

              {/* Description */}
              <div className="text-[10px] text-neutral-500 leading-tight mb-2 line-clamp-2">
                {ach.description}
              </div>

              {/* Rarity label */}
              <div
                className={`text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full border ${cfg.pill}`}
              >
                {cfg.label}
              </div>

              {/* XP reward */}
              {ach.xp_reward > 0 && (
                <div
                  className={`text-[10px] font-mono font-bold mt-1.5 ${
                    isUnlocked ? 'text-[#1B4D3E]' : 'text-neutral-400'
                  }`}
                >
                  +{ach.xp_reward} XP
                </div>
              )}

              {/* Unlocked date */}
              {isUnlocked && ach.unlocked_at && (
                <div className="text-[9px] text-neutral-400 mt-1 font-mono">
                  {new Date(ach.unlocked_at).toLocaleDateString()}
                </div>
              )}

              {/* Lock overlay icon */}
              {!isUnlocked && (
                <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-white/40">
                  <span className="material-symbols-outlined text-neutral-400 text-2xl">lock</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {displayed.length === 0 && (
        <div className="text-center py-12 text-neutral-400 text-xs italic">
          No achievements match this filter.
        </div>
      )}
    </div>
  );
}
