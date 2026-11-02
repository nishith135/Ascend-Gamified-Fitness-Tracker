import React, { useState } from 'react';

export default function Core10Card({ coreNutrients }) {
  const [activeTab, setActiveTab] = useState('core'); // 'core' | 'limit'

  if (!coreNutrients || coreNutrients.length === 0) return null;

  const filtered = coreNutrients.filter((n) =>
    activeTab === 'limit' ? n.kind === 'limit' : n.kind === 'goal'
  );

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-800">
        <div>
          <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest block">
            [ SYSTEM HONESTY MATRIX ]
          </span>
          <h2 className="text-base font-extrabold text-white tracking-wide">
            Core Micronutrients & Limits
          </h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Targets referenced from authoritative baseline standards. Missing values are displayed as unknown.
          </p>
        </div>

        {/* Tab Toggle */}
        <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => setActiveTab('core')}
            className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
              activeTab === 'core'
                ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Core Goals
          </button>
          <button
            onClick={() => setActiveTab('limit')}
            className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
              activeTab === 'limit'
                ? 'bg-rose-950 text-rose-300 border border-rose-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Intake Caps (Limits)
          </button>
        </div>
      </div>

      {/* Grid of Nutrients */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map((n) => {
          const isLimit = n.kind === 'limit';
          const target = n.target;
          const intake = n.intake;
          const percent =
            intake != null && target
              ? Math.min(Math.round((intake / target) * 100), 150)
              : 0;

          // Progress bar color logic
          let barColor = 'from-cyan-500 to-blue-500';
          if (isLimit) {
            barColor = percent > 100 ? 'from-rose-500 to-red-600' : 'from-emerald-500 to-teal-500';
          } else if (percent >= 100) {
            barColor = 'from-emerald-400 to-cyan-400';
          }

          return (
            <div
              key={n.key}
              className="p-3 bg-slate-950/60 border border-slate-800/80 rounded-lg flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start gap-2 mb-1">
                  <div>
                    <span className="font-semibold text-slate-200 text-xs">
                      {n.label}
                    </span>
                    {n.plain_label && (
                      <span className="text-[10px] text-slate-500 block">
                        {n.plain_label}
                      </span>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    {n.is_unknown ? (
                      <span className="font-mono text-xs text-slate-500 italic">
                        Unknown
                      </span>
                    ) : (
                      <span className="font-mono font-bold text-xs text-white">
                        {intake} <span className="text-[10px] text-slate-400">{n.unit}</span>
                      </span>
                    )}
                    {target && (
                      <span className="text-[10px] text-slate-500 font-mono block">
                        {isLimit ? 'max ' : 'goal '} {target} {n.unit}
                      </span>
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden my-2 border border-slate-800">
                  {n.is_unknown ? (
                    <div className="h-full bg-slate-800 w-full opacity-40" />
                  ) : (
                    <div
                      className={`h-full bg-gradient-to-r ${barColor} transition-all duration-300`}
                      style={{ width: `${Math.min(percent, 100)}%` }}
                    />
                  )}
                </div>
              </div>

              {/* Data completeness & Citation footer */}
              <div className="flex justify-between items-center text-[9px] font-mono text-slate-500 pt-1 border-t border-slate-900">
                <span className={n.is_unknown ? 'text-amber-500/80' : 'text-slate-400'}>
                  {n.data_completeness}
                </span>
                {n.source && (
                  <span className="truncate max-w-[130px] text-slate-600" title={n.source}>
                    {n.source}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

