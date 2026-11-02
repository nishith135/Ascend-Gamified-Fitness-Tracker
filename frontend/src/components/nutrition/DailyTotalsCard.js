import React from 'react';

export default function DailyTotalsCard({ summary, isLegacy }) {
  if (!summary) return null;

  const calories = summary.calories || 0;
  const calorieTarget = summary.calorie_target || 2200;
  const calPercent = Math.min(Math.round((calories / calorieTarget) * 100), 100);

  const protein = summary.protein_g || 0;
  const carbs = summary.carbs_g || 0;
  const fat = summary.fat_g || 0;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden">
      {/* Glow effect */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header with Honesty badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest block">
            DAILY FUEL GAUGES
          </span>
          <h2 className="text-lg font-extrabold text-white tracking-wide">
            Caloric & Macro Summary
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {isLegacy && (
            <span className="px-2.5 py-1 text-xs font-mono bg-purple-950 text-purple-300 border border-purple-600/40 rounded-full">
              Legacy record (no item breakdown)
            </span>
          )}
          {summary.is_approximate && (
            <span className="px-2.5 py-1 text-xs font-mono bg-amber-950 text-amber-300 border border-amber-500/50 rounded-full flex items-center gap-1.5 shadow-[0_0_10px_rgba(245,158,11,0.2)]">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
              Approximate ({summary.approximate_entries_count} estimated)
            </span>
          )}
        </div>
      </div>

      {/* Calorie Bar */}
      <div className="mb-5">
        <div className="flex justify-between items-baseline mb-1.5">
          <span className="text-xs text-slate-400">Total Calories</span>
          <div>
            <span className="text-xl font-extrabold text-white font-mono">
              {calories}
            </span>
            <span className="text-xs text-slate-500 font-mono"> / {calorieTarget} kcal</span>
          </div>
        </div>
        <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
          <div
            className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-500"
            style={{ width: `${calPercent}%` }}
          />
        </div>
      </div>

      {/* Macronutrient breakdown */}
      <div className="grid grid-cols-3 gap-3">
        {/* Protein */}
        <div className="p-3 bg-slate-950/70 border border-cyan-500/20 rounded-lg">
          <div className="text-[11px] font-mono text-cyan-400 uppercase mb-0.5">
            Protein
          </div>
          <div className="text-lg font-bold text-white font-mono">
            {protein}g
          </div>
          <div className="text-[10px] text-slate-500 font-mono">
            {Math.round(protein * 4)} kcal
          </div>
        </div>

        {/* Carbs */}
        <div className="p-3 bg-slate-950/70 border border-amber-500/20 rounded-lg">
          <div className="text-[11px] font-mono text-amber-400 uppercase mb-0.5">
            Carbohydrates
          </div>
          <div className="text-lg font-bold text-white font-mono">
            {carbs}g
          </div>
          <div className="text-[10px] text-slate-500 font-mono">
            {Math.round(carbs * 4)} kcal
          </div>
        </div>

        {/* Fat */}
        <div className="p-3 bg-slate-950/70 border border-rose-500/20 rounded-lg">
          <div className="text-[11px] font-mono text-rose-400 uppercase mb-0.5">
            Total Fat
          </div>
          <div className="text-lg font-bold text-white font-mono">
            {fat}g
          </div>
          <div className="text-[10px] text-slate-500 font-mono">
            {Math.round(fat * 9)} kcal
          </div>
        </div>
      </div>
    </div>
  );
}

