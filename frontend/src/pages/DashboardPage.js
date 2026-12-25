import React, { useState, useEffect, useCallback } from 'react';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useSystemNotification } from '../context/SystemNotificationContext';
import api from '../services/api';

const RANK_STYLES = {
  E: 'bg-neutral-100 text-neutral-600 border-neutral-200',
  D: 'bg-stone-100 text-stone-700 border-stone-200',
  C: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  B: 'bg-sky-50 text-sky-700 border-sky-200',
  A: 'bg-purple-50 text-purple-700 border-purple-200',
  S: 'bg-amber-50 text-amber-700 border-amber-200',
};

const QUEST_TYPE_CONFIG = {
  daily: { badge: 'bg-sky-50 border-sky-200 text-sky-700', icon: 'today' },
  weekly: { badge: 'bg-purple-50 border-purple-200 text-purple-700', icon: 'date_range' },
};

export default function DashboardPage() {
  const { user, refreshProfile } = useAuth();
  const { notify } = useSystemNotification();
  const [stats, setStats] = useState(null);
  const [quests, setQuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [aiQuests, setAiQuests] = useState([]);
  const [generatingAiQuests, setGeneratingAiQuests] = useState(false);

  const handleSummonAiQuests = async () => {
    setGeneratingAiQuests(true);
    try {
      const res = await api.generateQuests();
      if (res && res.quests) {
        setAiQuests(res.quests);
        notify({
          type: 'quest',
          message: `Generated ${res.quests.length} specialized coaching directives.`,
        });
      }
    } catch (err) {
      console.error('Failed to generate AI quests:', err);
      notify({
        type: 'system',
        message: 'Coaching directive calibration timed out. Please try again.',
      });
    } finally {
      setGeneratingAiQuests(false);
    }
  };

  const fetchData = useCallback(async () => {
    try {
      const [dashData, questData] = await Promise.all([
        api.getDashboardStats(),
        api.getTodayQuests(),
        refreshProfile(),
      ]);
      setStats(dashData);
      setQuests(questData);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, [refreshProfile]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading || !user) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-3 border-brand-forest border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const xpPercent = user.xp_for_next_level > 0
    ? Math.min((user.xp_progress / user.xp_for_next_level) * 100, 100)
    : 0;

  const rankStyle = RANK_STYLES[user.rank] || RANK_STYLES.E;

  const activeQuests = quests.filter(q => q.status === 'active');
  const completedQuests = quests.filter(q => q.status === 'completed').length;
  const totalQuests = quests.length;
  const weeklyQuest = quests.find(q => q.quest_type === 'weekly');

  // Weekly ring progress — completed workouts this week vs goal
  const weeklyGoal = weeklyQuest?.goal_target || 5;
  const weeklyDone = stats?.week_sessions || 0;
  const weeklyPct = Math.min((weeklyDone / weeklyGoal) * 100, 100);
  const ringR = 25;
  const ringCirc = 2 * Math.PI * ringR;

  return (
    <div className="space-y-4 flex flex-col pb-6 text-neutral-800">

      {/* ── Athlete Profile Card ── */}
      <section className="app-card p-4 space-y-4">
        <div className="flex items-start gap-3.5">
          {/* Avatar */}
          <div className="w-13 h-13 w-[52px] h-[52px] rounded-full bg-brand-forest text-white flex items-center justify-center text-xl font-bold tracking-wider shadow-sm flex-shrink-0">
            {user.username?.charAt(0).toUpperCase()}
          </div>

          <div className="flex-1 min-w-0">
            <h2 className="text-base font-semibold text-neutral-900 truncate tracking-tight">
              {user.username}
            </h2>
            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
              <span className="text-xs font-semibold text-brand-forest bg-brand-forest-soft px-2 py-0.5 rounded-md">
                LVL {user.level}
              </span>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-md border ${rankStyle}`}>
                {user.rank}-RANK
              </span>
              <span className="text-xs font-medium text-neutral-600 flex items-center gap-1 bg-neutral-100 px-2 py-0.5 rounded-md border border-neutral-200/60">
                <span className="material-symbols-outlined text-[14px] text-amber-500" style={{ fontVariationSettings: "'FILL' 1" }}>
                  local_fire_department
                </span>
                <span className="tabular-nums font-semibold">{user.current_streak || 0}d</span> streak
              </span>
            </div>
          </div>

          {/* Weekly Workout Ring */}
          <div className="flex flex-col items-center flex-shrink-0 ml-1">
            <svg width="60" height="60" viewBox="0 0 60 60">
              <circle cx="30" cy="30" r={ringR} fill="none" stroke="#E9ECEF" strokeWidth="4.5" />
              <circle
                cx="30" cy="30" r={ringR}
                fill="none"
                stroke="#1B4D3E"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringCirc - (ringCirc * weeklyPct / 100)}
                transform="rotate(-90 30 30)"
                style={{ transition: 'stroke-dashoffset 0.8s ease' }}
              />
              <text
                x="30" y="30"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#1B4D3E"
                fontSize="12"
                fontWeight="700"
                className="tabular-nums"
              >
                {weeklyDone}/{weeklyGoal}
              </text>
            </svg>
            <span className="text-[9px] text-neutral-500 font-semibold tracking-wider uppercase mt-1">
              Weekly
            </span>
          </div>
        </div>

        {/* XP Progress Bar */}
        <div className="space-y-1.5 pt-1">
          <div className="flex justify-between items-center text-xs text-neutral-500 font-medium">
            <span>XP to Level {user.level + 1}</span>
            <span className="tabular-nums font-semibold text-neutral-700">
              {user.xp_progress} / {user.xp_for_next_level}
            </span>
          </div>
          <div className="h-2 w-full bg-neutral-100 rounded-full overflow-hidden border border-neutral-200/60">
            <div
              className="h-full bg-brand-forest rounded-full transition-all duration-700"
              style={{ width: `${xpPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* ── Core Attributes ── */}
      <section className="app-card p-4">
        <div className="flex items-center gap-2 mb-3.5 pb-2.5 border-b border-app-border">
          <span className="material-symbols-outlined text-brand-forest text-[18px]">equalizer</span>
          <h3 className="text-xs font-semibold tracking-wider text-neutral-700 uppercase">Core Attributes</h3>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { label: 'STR', value: user.stat_str, desc: 'Strength', icon: 'fitness_center' },
            { label: 'VIT', value: user.stat_vit, desc: 'Vitality', icon: 'favorite' },
            { label: 'AGI', value: user.stat_agi, desc: 'Agility', icon: 'directions_run' },
            { label: 'END', value: user.stat_end, desc: 'Endurance', icon: 'timer' },
            { label: 'FLX', value: user.stat_flx, desc: 'Flexibility', icon: 'self_improvement' },
            { label: 'PER', value: user.stat_per, desc: 'Perception', icon: 'visibility' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col items-center bg-[#F8F9FA] p-2.5 rounded-xl border border-app-border hover:border-neutral-300 transition-colors"
            >
              <span className="material-symbols-outlined text-neutral-400 text-[18px] mb-1" style={{ fontVariationSettings: "'FILL' 1" }}>
                {stat.icon}
              </span>
              <span className="text-[10px] font-semibold text-neutral-500 tracking-wider">
                {stat.label}
              </span>
              <span className="text-base font-bold text-neutral-900 tabular-nums mt-0.5">
                {stat.value || 0}
              </span>
              <span className="text-[9px] text-neutral-400 truncate max-w-full">
                {stat.desc}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Stat Radar ── */}
      <section className="app-card p-4">
        <div className="flex items-center gap-2 mb-2 pb-2.5 border-b border-app-border">
          <span className="material-symbols-outlined text-brand-forest text-[18px]">radar</span>
          <h3 className="text-xs font-semibold tracking-wider text-neutral-700 uppercase">Stat Radar</h3>
        </div>
        <ResponsiveContainer width="100%" height={210}>
          <RadarChart
            data={[
              { stat: 'STR', value: user.stat_str || 0 },
              { stat: 'VIT', value: user.stat_vit || 0 },
              { stat: 'AGI', value: user.stat_agi || 0 },
              { stat: 'END', value: user.stat_end || 0 },
              { stat: 'FLX', value: user.stat_flx || 0 },
              { stat: 'PER', value: user.stat_per || 0 },
            ]}
            margin={{ top: 10, right: 25, bottom: 10, left: 25 }}
          >
            <PolarGrid stroke="#E9ECEF" />
            <PolarAngleAxis
              dataKey="stat"
              tick={{ fill: '#6C757D', fontSize: 11, fontWeight: 600 }}
            />
            <Radar
              dataKey="value"
              stroke="#1B4D3E"
              fill="#1B4D3E"
              fillOpacity={0.16}
              strokeWidth={2}
              dot={{ fill: '#1B4D3E', r: 3, strokeWidth: 0 }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </section>

      {/* ── Today's plan ── */}
      <section className="app-card p-4">
        <div className="flex items-center justify-between mb-3.5 pb-2.5 border-b border-app-border">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-brand-forest text-[18px]">task_alt</span>
            <h3 className="text-xs font-semibold tracking-wider text-neutral-700 uppercase">
              Today’s plan
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleSummonAiQuests}
              disabled={generatingAiQuests}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-brand-forest-soft hover:bg-brand-forest/10 text-brand-forest text-xs font-medium border border-brand-forest/20 transition-all duration-150 active:scale-95 disabled:opacity-50"
              title="Get personalized coaching suggestions"
            >
              <span className={`material-symbols-outlined text-[13px] ${generatingAiQuests ? 'animate-spin' : ''}`}>
                {generatingAiQuests ? 'sync' : 'auto_awesome'}
              </span>
              {generatingAiQuests ? 'Preparing…' : 'Coach suggestions'}
            </button>
            {totalQuests > 0 && (
              <span className="text-xs font-medium text-neutral-500 tabular-nums">
                {completedQuests}/{totalQuests}
              </span>
            )}
          </div>
        </div>

        {/* Coach suggestions panel */}
        {aiQuests.length > 0 && (
          <div className="mb-3.5 p-3 rounded-xl bg-[#F8F9FA] border border-brand-forest/20 shadow-card-subtle">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-brand-forest tracking-wide flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[14px]">psychology</span>
                Coach suggestions
              </span>
              <button
                onClick={() => setAiQuests([])}
                className="w-6 h-6 flex items-center justify-center text-neutral-400 hover:text-neutral-700 rounded-full hover:bg-neutral-200/50 transition-colors"
                aria-label="Dismiss AI directives"
              >
                ✕
              </button>
            </div>
            <div className="space-y-2">
              {aiQuests.map((aq, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-white border border-app-border text-left shadow-sm">
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-xs font-bold text-neutral-900">{aq.title}</span>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded tabular-nums flex-shrink-0">
                      +{aq.xp_reward} XP
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 mt-1 leading-relaxed">{aq.description}</p>
                  {aq.flavor && (
                    <p className="text-[11px] text-neutral-500 italic mt-1 font-serif">"{aq.flavor}"</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeQuests.length === 0 && (
          <p className="text-neutral-500 text-xs italic text-center py-3">
            {completedQuests > 0 ? '✓ Your plan is complete for today.' : 'Loading today’s plan…'}
          </p>
        )}

        <ul className="space-y-3">
          {activeQuests.map((quest) => {
            const cfg = QUEST_TYPE_CONFIG[quest.quest_type] || QUEST_TYPE_CONFIG.daily;
            return (
              <li key={quest.id} className="p-3 rounded-xl bg-[#F8F9FA] border border-app-border space-y-2">
                <div className="flex items-start gap-2.5">
                  <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-semibold tracking-wider border flex-shrink-0 mt-0.5 ${cfg.badge}`}>
                    <span className="material-symbols-outlined text-[11px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                      {cfg.icon}
                    </span>
                    {quest.quest_type === 'weekly' ? 'Weekly' : 'Today'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-neutral-900 leading-snug">
                      {quest.title}
                    </div>
                    <div className="text-[11px] text-neutral-500 mt-0.5 leading-normal">
                      {quest.description}
                    </div>
                  </div>
                  <div className="text-emerald-700 font-semibold text-xs tabular-nums flex-shrink-0 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                    +{quest.xp_reward} XP
                  </div>
                </div>

                {/* Progress bar */}
                <div className="flex items-center gap-2 pt-1">
                  <div className="flex-1 h-1.5 bg-neutral-200/70 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand-forest rounded-full transition-all duration-300"
                      style={{ width: `${quest.progress_pct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-neutral-500 tabular-nums flex-shrink-0">
                    {quest.goal_current}/{quest.goal_target}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>

        {/* Completed plan section */}
        {completedQuests > 0 && (
          <div className="mt-3.5 pt-3 border-t border-app-border space-y-1.5">
            <span className="text-[10px] font-semibold text-neutral-400 tracking-wider uppercase block mb-1">
              Completed Today
            </span>
            {quests.filter(q => q.status === 'completed').map(quest => (
              <div key={quest.id} className="flex items-center gap-2 py-1 px-2 rounded bg-[#F8F9FA]/80">
                <span className="material-symbols-outlined text-[15px] text-emerald-600">
                  check_circle
                </span>
                <span className="text-xs text-neutral-500 line-through truncate flex-1">
                  {quest.title}
                </span>
                <span className="text-[11px] text-neutral-400 font-semibold tabular-nums ml-auto">
                  +{quest.xp_reward} XP
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── Recent Workouts ── */}
      <section className="app-card p-4">
        <div className="flex items-center justify-between mb-3.5 pb-2.5 border-b border-app-border">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-brand-forest text-[18px]">history</span>
            <h3 className="text-xs font-semibold tracking-wider text-neutral-700 uppercase">
              Recent Workouts
            </h3>
          </div>
          {stats && (
            <span className="text-xs font-medium text-neutral-500 tabular-nums">
              {stats.total_sessions} total
            </span>
          )}
        </div>
        <div className="space-y-2.5">
          {stats?.recent_sessions && stats.recent_sessions.length > 0 ? (
            stats.recent_sessions.map((session) => (
              <div
                key={session.id}
                className="flex justify-between items-center p-3 bg-[#F8F9FA] rounded-xl border border-app-border hover:bg-neutral-100/70 transition-colors"
              >
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-semibold text-neutral-900 truncate">
                    {session.name}
                  </span>
                  <span className="text-xs text-neutral-500 mt-0.5">
                    {new Date(session.started_at).toLocaleDateString()} · {session.set_count} sets
                    {session.duration_minutes ? ` · ${session.duration_minutes}m` : ''}
                  </span>
                </div>
                <div className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200 tabular-nums flex-shrink-0 ml-3">
                  +{session.xp_earned} XP
                </div>
              </div>
            ))
          ) : (
            <div className="text-center p-4 text-neutral-400 text-xs italic">
              No workouts logged yet.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
