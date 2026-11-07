import React, { useState } from 'react';

export default function WaterReservoirCard({ waterMl = 0, waterTargetMl = 3000, onAddWater }) {
  const [adding, setAdding] = useState(false);
  const percent = Math.min(Math.round((waterMl / waterTargetMl) * 100), 100);

  const handleQuickAdd = async (amount) => {
    try {
      setAdding(true);
      await onAddWater(amount);
    } catch (err) {
      console.error('Failed to add water:', err);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="app-card p-4 space-y-3.5">
      <div className="flex items-center justify-between pb-2 border-b border-app-border">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[#228BE6] text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            water_drop
          </span>
          <div>
            <span className="text-[10px] font-semibold tracking-wider text-neutral-500 uppercase block">
              Hydration Tracker
            </span>
            <h3 className="text-base font-bold text-neutral-900 tracking-tight">
              Daily Water Intake
            </h3>
          </div>
        </div>

        <div className="text-right">
          <span className="text-lg font-bold text-neutral-900 tabular-nums">
            {waterMl}
          </span>
          <span className="text-xs font-medium text-neutral-500 tabular-nums"> / {waterTargetMl} ml</span>
        </div>
      </div>

      {/* Hydration progress bar */}
      <div className="w-full h-2.5 bg-neutral-100 rounded-full overflow-hidden border border-neutral-200/60">
        <div
          className="h-full bg-[#228BE6] rounded-full transition-all duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>

      {/* Quick Add Buttons */}
      <div className="flex gap-2 pt-0.5">
        {[250, 500, 1000].map((amount) => (
          <button
            key={amount}
            onClick={() => handleQuickAdd(amount)}
            disabled={adding}
            className="flex-1 py-2 bg-[#F8F9FA] hover:bg-sky-50 active:bg-sky-100 border border-neutral-200/80 hover:border-sky-300 text-sky-800 rounded-xl text-xs font-semibold tabular-nums transition-all flex items-center justify-center gap-1 active:scale-95 disabled:opacity-50"
            title={`Log ${amount}ml of water`}
          >
            +{amount} ml
          </button>
        ))}
      </div>
    </div>
  );
}
