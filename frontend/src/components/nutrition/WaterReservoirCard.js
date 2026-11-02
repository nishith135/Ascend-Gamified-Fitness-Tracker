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
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden">
      {/* Glow effect */}
      <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />

      <div className="flex items-center justify-between mb-3">
        <div>
          <span className="text-[10px] font-mono text-blue-400 uppercase tracking-widest block">
            MANA RESERVOIR
          </span>
          <h3 className="text-base font-extrabold text-white tracking-wide">
            Hydration (Water)
          </h3>
        </div>

        <div className="text-right">
          <span className="text-xl font-bold font-mono text-blue-400">
            {waterMl}
          </span>
          <span className="text-xs text-slate-500 font-mono"> / {waterTargetMl} ml</span>
        </div>
      </div>

      {/* Mana progress bar */}
      <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800 mb-4">
        <div
          className="h-full bg-gradient-to-r from-blue-600 via-cyan-500 to-sky-400 transition-all duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>

      {/* Quick Add Buttons */}
      <div className="flex gap-2">
        <button
          onClick={() => handleQuickAdd(250)}
          disabled={adding}
          className="flex-1 py-1.5 bg-slate-950 hover:bg-blue-950/60 border border-slate-800 hover:border-blue-500/50 text-blue-300 rounded-lg text-xs font-semibold font-mono transition-all flex items-center justify-center gap-1"
        >
          +250 ml
        </button>
        <button
          onClick={() => handleQuickAdd(500)}
          disabled={adding}
          className="flex-1 py-1.5 bg-slate-950 hover:bg-blue-950/60 border border-slate-800 hover:border-blue-500/50 text-blue-300 rounded-lg text-xs font-semibold font-mono transition-all flex items-center justify-center gap-1"
        >
          +500 ml
        </button>
        <button
          onClick={() => handleQuickAdd(1000)}
          disabled={adding}
          className="flex-1 py-1.5 bg-slate-950 hover:bg-blue-950/60 border border-slate-800 hover:border-blue-500/50 text-blue-300 rounded-lg text-xs font-semibold font-mono transition-all flex items-center justify-center gap-1"
        >
          +1000 ml
        </button>
      </div>
    </div>
  );
}

