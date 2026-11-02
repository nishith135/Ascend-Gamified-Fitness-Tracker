import React from 'react';
import FoodEntryRow from './FoodEntryRow';

export default function MealSection({
  title,
  mealKey,
  mealData,
  onAddFood,
  onUpdateEntry,
  onDeleteEntry,
}) {
  const entries = mealData?.entries || [];
  const subtotal = mealData?.subtotal || {};

  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 transition-all">
      {/* Meal Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-3">
        <div className="flex items-center gap-2.5">
          <h3 className="font-bold text-white text-sm tracking-wide capitalize">
            {title}
          </h3>
          {subtotal.is_approximate && (
            <span className="px-1.5 py-0.2 text-[9px] font-mono bg-amber-950 text-amber-400 border border-amber-600/40 rounded">
              ~Approx
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="font-mono font-bold text-cyan-400 text-sm">
              {subtotal.calories ? `${subtotal.calories} kcal` : '0 kcal'}
            </span>
            <div className="text-[10px] text-slate-500 font-mono">
              P: {subtotal.protein_g || 0}g | C: {subtotal.carbs_g || 0}g | F: {subtotal.fat_g || 0}g
            </div>
          </div>

          <button
            onClick={() => onAddFood(mealKey)}
            className="px-2.5 py-1 bg-slate-800 hover:bg-cyan-950 hover:border-cyan-500/50 border border-slate-700 text-cyan-300 rounded-lg text-xs font-semibold transition-all flex items-center gap-1"
          >
            + Add
          </button>
        </div>
      </div>

      {/* Entries List */}
      {entries.length === 0 ? (
        <div className="py-4 text-center text-slate-500 text-xs italic">
          No food logged for {title.toLowerCase()} yet.
        </div>
      ) : (
        <div className="space-y-1.5">
          {entries.map((entry) => (
            <FoodEntryRow
              key={entry.id}
              entry={entry}
              onUpdate={onUpdateEntry}
              onDelete={onDeleteEntry}
            />
          ))}
        </div>
      )}
    </div>
  );
}

