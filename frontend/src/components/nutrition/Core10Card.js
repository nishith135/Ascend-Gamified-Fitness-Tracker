import React, { useState } from 'react';

export default function Core10Card({ coreNutrients }) {
  const [activeTab, setActiveTab] = useState('core'); // 'core' | 'limit'

  if (!coreNutrients || coreNutrients.length === 0) return null;

  const filtered = coreNutrients.filter((n) =>
    activeTab === 'limit' ? n.kind === 'limit' : n.kind === 'goal'
  );

  return (
    <div className="app-card p-4 space-y-3.5">
      {/* Header */}
      <div className="flex flex-col gap-2.5 pb-2.5 border-b border-app-border">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-semibold tracking-wider text-neutral-500 uppercase block">
              Nutrient Density
            </span>
            <h2 className="text-base font-bold text-neutral-900 tracking-tight">
              Micronutrient Targets & Caps
            </h2>
          </div>

          {/* Tab Toggle Segmented Control */}
          <div className="flex bg-[#F1F3F5] p-1 rounded-xl border border-app-border shrink-0">
            <button
              onClick={() => setActiveTab('core')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'core'
                  ? 'bg-white text-brand-forest shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-800'
              }`}
            >
              Core Goals
            </button>
            <button
              onClick={() => setActiveTab('limit')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'limit'
                  ? 'bg-white text-rose-700 shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-800'
              }`}
            >
              Intake Caps
            </button>
          </div>
        </div>

        <p className="text-[11px] text-neutral-500 leading-normal">
          Targets referenced from ICMR-NIN RDA standards. Unmeasured values are represented as unknown (Null vs Zero standard).
        </p>
      </div>

      {/* List of Nutrients */}
      <div className="grid grid-cols-1 gap-2.5">
        {filtered.map((n) => {
          const isLimit = n.kind === 'limit';
          const target = n.target;
          const intake = n.intake;
          const percent =
            intake != null && target
              ? Math.min(Math.round((intake / target) * 100), 150)
              : 0;

          // Progress bar color logic
          let barBg = 'bg-brand-forest';
          if (isLimit) {
            barBg = percent > 100 ? 'bg-rose-500' : 'bg-emerald-600';
          } else if (percent >= 100) {
            barBg = 'bg-emerald-600';
          }

          return (
            <div
              key={n.key}
              className="p-3 bg-[#F8F9FA] border border-app-border rounded-xl flex flex-col justify-between space-y-1.5"
            >
              <div>
                <div className="flex justify-between items-start gap-2 mb-1">
                  <div>
                    <span className="font-semibold text-neutral-900 text-xs">
                      {n.label}
                    </span>
                    {n.plain_label && (
                      <span className="text-[10px] text-neutral-500 block">
                        {n.plain_label}
                      </span>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    {n.is_unknown ? (
                      <span className="text-xs text-neutral-400 italic font-medium">
                        Unknown
                      </span>
                    ) : (
                      <span className="font-bold text-xs text-neutral-900 tabular-nums">
                        {intake} <span className="text-[10px] text-neutral-500">{n.unit}</span>
                      </span>
                    )}
                    {target && (
                      <span className="text-[10px] text-neutral-400 tabular-nums block">
                        {isLimit ? 'Max ' : 'Goal '} {target} {n.unit}
                      </span>
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full h-1.5 bg-neutral-200/70 rounded-full overflow-hidden my-1">
                  {n.is_unknown ? (
                    <div className="h-full bg-neutral-300 w-full opacity-30" />
                  ) : (
                    <div
                      className={`h-full ${barBg} rounded-full transition-all duration-300`}
                      style={{ width: `${Math.min(percent, 100)}%` }}
                    />
                  )}
                </div>
              </div>

              {/* Data completeness & Citation footer */}
              <div className="flex justify-between items-center text-[10px] text-neutral-400 pt-1 border-t border-neutral-200/60">
                <span className={n.is_unknown ? 'text-amber-600/90 font-medium' : 'text-neutral-500'}>
                  {n.data_completeness}
                </span>
                {n.source && (
                  <span className="truncate max-w-[140px] text-neutral-400" title={n.source}>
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
