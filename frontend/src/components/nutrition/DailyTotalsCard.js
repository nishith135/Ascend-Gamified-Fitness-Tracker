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
    <div className="app-card p-4 space-y-4">
      {/* Header with Honesty / Legacy Badges */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-app-border">
        <div>
          <span className="text-[10px] font-semibold tracking-wider text-neutral-500 uppercase block">
            Daily Summary
          </span>
          <h2 className="text-base font-bold text-neutral-900 tracking-tight">
            Caloric & Macro Intake
          </h2>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {isLegacy && (
            <span className="px-2 py-0.5 text-[11px] font-medium bg-purple-50 text-purple-700 border border-purple-200/80 rounded-md">
              Legacy record
            </span>
          )}
          {summary.is_approximate && (
            <span className="px-2 py-0.5 text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200/80 rounded-md flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              Approximate ({summary.approximate_entries_count})
            </span>
          )}
        </div>
      </div>

      {/* Calorie Bar */}
      <div className="space-y-1.5">
        <div className="flex justify-between items-baseline">
          <span className="text-xs font-medium text-neutral-500">Total Calories</span>
          <div>
            <span className="text-lg font-bold text-neutral-900 tabular-nums">
              {calories}
            </span>
            <span className="text-xs font-medium text-neutral-500 tabular-nums"> / {calorieTarget} kcal</span>
          </div>
        </div>
        <div className="w-full h-2.5 bg-neutral-100 rounded-full overflow-hidden border border-neutral-200/60">
          <div
            className="h-full bg-brand-forest rounded-full transition-all duration-500"
            style={{ width: `${calPercent}%` }}
          />
        </div>
      </div>

      {/* Macronutrient breakdown (Semantic Colors) */}
      <div className="grid grid-cols-3 gap-2.5">
        {/* Protein — Vibrant Purple #7950F2 */}
        <div className="p-3 bg-[#F8F9FA] border border-app-border rounded-xl flex flex-col">
          <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7950F2] mb-1">
            <span className="w-2 h-2 rounded-full bg-[#7950F2]" />
            Protein
          </div>
          <div className="text-lg font-bold text-neutral-900 tabular-nums">
            {protein}g
          </div>
          <div className="text-[10px] text-neutral-400 tabular-nums mt-0.5">
            {Math.round(protein * 4)} kcal
          </div>
        </div>

        {/* Carbs — Warm Golden Amber #FAB005 */}
        <div className="p-3 bg-[#F8F9FA] border border-app-border rounded-xl flex flex-col">
          <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D97706] mb-1">
            <span className="w-2 h-2 rounded-full bg-[#FAB005]" />
            Carbs
          </div>
          <div className="text-lg font-bold text-neutral-900 tabular-nums">
            {carbs}g
          </div>
          <div className="text-[10px] text-neutral-400 tabular-nums mt-0.5">
            {Math.round(carbs * 4)} kcal
          </div>
        </div>

        {/* Fat — Warm Coral Red #FA5252 */}
        <div className="p-3 bg-[#F8F9FA] border border-app-border rounded-xl flex flex-col">
          <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FA5252] mb-1">
            <span className="w-2 h-2 rounded-full bg-[#FA5252]" />
            Fat
          </div>
          <div className="text-lg font-bold text-neutral-900 tabular-nums">
            {fat}g
          </div>
          <div className="text-[10px] text-neutral-400 tabular-nums mt-0.5">
            {Math.round(fat * 9)} kcal
          </div>
        </div>
      </div>
    </div>
  );
}
