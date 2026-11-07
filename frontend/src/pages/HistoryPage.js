import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import CalendarHeatmap from 'react-calendar-heatmap';
import api from '../services/api';

// ── Helpers ────────────────────────────────────────────────────────────────────

/** Aggregate finished sessions into weekly XP buckets (last 12 weeks). */
function buildVolumeChartData(sessions) {
  const buckets = {};

  sessions.forEach((s) => {
    if (!s.started_at) return;
    const date = new Date(s.started_at);
    const jan1 = new Date(date.getFullYear(), 0, 1);
    const weekNum = Math.ceil(((date - jan1) / 86400000 + jan1.getDay() + 1) / 7);
    const key = `W${String(weekNum).padStart(2, '0')}`;
    buckets[key] = (buckets[key] || 0) + (s.xp_earned || 0);
  });

  return Object.entries(buckets)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([week, xp]) => ({ week, xp }));
}

/** Build heatmap values — session count per day over last 4 months. */
function buildHeatmapValues(sessions) {
  const counts = {};
  sessions.forEach((s) => {
    if (!s.started_at) return;
    const day = s.started_at.slice(0, 10);
    counts[day] = (counts[day] || 0) + 1;
  });
  return Object.entries(counts).map(([date, count]) => ({ date, count }));
}

function heatmapClass(value) {
  if (!value || value.count === 0) return 'color-empty';
  if (value.count === 1) return 'color-scale-1';
  if (value.count === 2) return 'color-scale-2';
  if (value.count === 3) return 'color-scale-3';
  return 'color-scale-4';
}

function VolumeTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-app-border rounded-xl p-2.5 text-xs shadow-md">
      <div className="text-neutral-500 font-medium">{label}</div>
      <div className="text-brand-forest font-bold tabular-nums">+{payload[0].value} XP</div>
    </div>
  );
}

// ── Component ──────────────────────────────────────────────────────────────────
export default function HistoryPage() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSession, setSelectedSession] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    const fetchSessions = async () => {
      try {
        const data = await api.getSessions();
        setSessions((data.results || data).filter((s) => s.finished_at));
      } catch (err) {
        console.error('Failed to load sessions:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSessions();
  }, []);

  const viewDetail = async (session) => {
    setDetailLoading(true);
    try {
      const data = await api.getSession(session.id);
      setSelectedSession(data);
    } catch (err) {
      console.error('Failed to load session detail:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  const groupedSets = {};
  if (selectedSession?.sets) {
    selectedSession.sets.forEach((set) => {
      if (!groupedSets[set.exercise]) {
        groupedSets[set.exercise] = { name: set.exercise_name, stat: set.exercise_stat, sets: [] };
      }
      groupedSets[set.exercise].sets.push(set);
    });
  }

  const volumeData = buildVolumeChartData(sessions);
  const heatmapValues = buildHeatmapValues(sessions);
  const today = new Date();
  const heatmapStart = new Date(today);
  heatmapStart.setMonth(heatmapStart.getMonth() - 4);

  return (
    <div className="space-y-4 pb-6 text-neutral-800">
      {/* ── Top Header Card ── */}
      <section className="app-card p-3.5 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-semibold tracking-wider text-neutral-500 uppercase block">
            Activity Log
          </span>
          <h1 className="text-base font-bold text-neutral-900 tracking-tight">
            Workout History
          </h1>
        </div>
        <div className="text-xs font-semibold text-brand-forest tabular-nums bg-brand-forest-soft px-2.5 py-1 rounded-lg">
          {sessions.length} sessions
        </div>
      </section>

      {/* ── Volume Chart & Consistency Map ── */}
      {!loading && sessions.length > 0 && (
        <>
          {/* XP Volume Chart */}
          <section className="app-card p-4 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-app-border">
              <span className="material-symbols-outlined text-brand-forest text-[18px]">bar_chart</span>
              <h2 className="text-xs font-semibold tracking-wider text-neutral-700 uppercase">
                Weekly XP Volume (Last 12 Weeks)
              </h2>
            </div>
            {volumeData.length > 0 ? (
              <ResponsiveContainer width="100%" height={150}>
                <BarChart data={volumeData} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                  <XAxis
                    dataKey="week"
                    tick={{ fill: '#6C757D', fontSize: 10 }}
                    axisLine={{ stroke: '#E9ECEF' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#6C757D', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<VolumeTooltip />} cursor={{ fill: 'rgba(27, 77, 62, 0.05)' }} />
                  <Bar dataKey="xp" radius={[4, 4, 0, 0]} maxBarSize={28}>
                    {volumeData.map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={idx === volumeData.length - 1 ? '#1B4D3E' : '#74B398'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-neutral-400 text-xs italic py-6">
                Complete workouts across multiple weeks to see your volume trend.
              </p>
            )}
          </section>

          {/* Consistency Heatmap */}
          <section className="app-card p-4 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-app-border">
              <span className="material-symbols-outlined text-brand-forest text-[18px]">calendar_month</span>
              <h2 className="text-xs font-semibold tracking-wider text-neutral-700 uppercase">
                Consistency Map
              </h2>
            </div>
            <div className="overflow-x-auto py-1">
              <CalendarHeatmap
                startDate={heatmapStart}
                endDate={today}
                values={heatmapValues}
                classForValue={heatmapClass}
                tooltipDataAttrs={(value) =>
                  value && value.date
                    ? { 'data-tip': `${value.date}: ${value.count} session${value.count !== 1 ? 's' : ''}` }
                    : { 'data-tip': 'No sessions' }
                }
                showWeekdayLabels
              />
            </div>
            {/* Legend */}
            <div className="flex items-center gap-2 pt-1 border-t border-app-border justify-end text-[10px] text-neutral-500 font-medium">
              <span>Less</span>
              {['color-empty', 'color-scale-1', 'color-scale-2', 'color-scale-3', 'color-scale-4'].map((cls) => (
                <svg key={cls} width="11" height="11" viewBox="0 0 11 11">
                  <rect width="11" height="11" rx="2.5" className={`react-calendar-heatmap ${cls}`} />
                </svg>
              ))}
              <span>More</span>
            </div>
          </section>
        </>
      )}

      {/* ── Completed Session List ── */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-3 border-brand-forest border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : sessions.length === 0 ? (
        <div className="app-card p-8 rounded-2xl text-center space-y-2 border-dashed border-2 border-app-border">
          <span className="material-symbols-outlined text-3xl text-neutral-400">history_toggle_off</span>
          <h3 className="text-sm font-bold text-neutral-900">No Completed Workouts Yet</h3>
          <p className="text-xs text-neutral-500">
            Finished workout sessions will be archived here with detailed set logs.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sessions.map((session) => (
            <div
              key={session.id}
              className="app-card p-3.5 flex justify-between items-center cursor-pointer hover:border-brand-forest/40 transition-colors"
              onClick={() => viewDetail(session)}
            >
              <div className="min-w-0 pr-3">
                <div className="font-bold text-sm text-neutral-900 truncate">
                  {session.name}
                </div>
                <div className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
                  {new Date(session.started_at).toLocaleDateString()} • {session.set_count} sets
                  {session.duration_minutes ? ` • ${session.duration_minutes}m` : ''}
                </div>
              </div>
              <div className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200 tabular-nums shrink-0 ml-2">
                +{session.xp_earned} XP
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Detail Modal ── */}
      {selectedSession && (
        <div
          className="fixed inset-0 z-50 bg-neutral-900/60 backdrop-blur-sm flex items-center justify-center p-3 animate-fade-in"
          onClick={() => setSelectedSession(null)}
        >
          <div
            className="relative w-full max-w-[420px] max-h-[90dvh] flex flex-col bg-white rounded-2xl shadow-2xl border border-app-border overflow-hidden text-neutral-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3.5 border-b border-app-border bg-[#F8F9FA] flex justify-between items-center">
              <h3 className="text-base font-bold text-neutral-900 tracking-tight truncate pr-2">
                {selectedSession.name}
              </h3>
              <button
                className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-neutral-700 hover:bg-neutral-200/50 transition-colors shrink-0"
                onClick={() => setSelectedSession(null)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <div className="overflow-y-auto flex-1 p-4 space-y-4 text-xs">
              {detailLoading ? (
                <div className="flex justify-center py-8">
                  <div className="w-6 h-6 border-2 border-brand-forest border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : (
                <>
                  {/* Summary Metric Wells */}
                  <div className="grid grid-cols-3 gap-2 bg-[#F8F9FA] p-3 rounded-xl border border-app-border">
                    <div className="text-center">
                      <div className="text-[10px] text-neutral-400 font-medium uppercase mb-0.5">Date</div>
                      <div className="font-semibold text-xs text-neutral-900 tabular-nums">
                        {new Date(selectedSession.started_at).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="text-center border-l border-app-border">
                      <div className="text-[10px] text-neutral-400 font-medium uppercase mb-0.5">Duration</div>
                      <div className="font-semibold text-xs text-neutral-900 tabular-nums">
                        {selectedSession.duration_minutes || 0}m
                      </div>
                    </div>
                    <div className="text-center border-l border-app-border">
                      <div className="text-[10px] text-neutral-400 font-medium uppercase mb-0.5">XP Earned</div>
                      <div className="font-bold text-xs text-emerald-700 tabular-nums">
                        +{selectedSession.xp_earned}
                      </div>
                    </div>
                  </div>

                  {/* Grouped Exercise Set Tables */}
                  <div className="space-y-3">
                    {Object.entries(groupedSets).map(([exerciseId, group]) => (
                      <div key={exerciseId} className="border border-app-border rounded-xl overflow-hidden bg-white">
                        <div className="bg-[#F8F9FA] px-3 py-2 flex justify-between items-center border-b border-app-border">
                          <span className="font-bold text-xs text-neutral-900">{group.name}</span>
                          {group.stat && (
                            <span className="text-[10px] bg-brand-forest-soft text-brand-forest px-1.5 py-0.5 rounded font-semibold uppercase">
                              {group.stat}
                            </span>
                          )}
                        </div>
                        <div className="p-2 space-y-1">
                          {group.sets.map((set) => (
                            <div
                              key={set.id}
                              className="flex justify-between items-center text-xs px-2.5 py-1.5 bg-[#F8F9FA] rounded-lg tabular-nums"
                            >
                              <span className="font-semibold text-neutral-500 w-8">Set {set.set_number}</span>
                              <span className="text-neutral-800 text-center flex-1">{set.reps} reps</span>
                              <span className="text-neutral-900 font-semibold text-right w-16">
                                {set.weight_kg ? `${set.weight_kg} kg` : '—'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="p-3 border-t border-app-border">
              <button
                onClick={() => setSelectedSession(null)}
                className="w-full py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-semibold rounded-xl text-xs transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
