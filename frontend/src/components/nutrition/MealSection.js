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
    <div className="app-card p-3.5 space-y-3">
      {/* Meal Header */}
      <div className="flex items-center justify-between pb-2.5 border-b border-app-border">
        <div className="flex items-center gap-2">
          <h3 className="font-bold text-neutral-900 text-sm tracking-tight capitalize">
            {title}
          </h3>
          {subtotal.is_approximate && (
            <span className="px-1.5 py-0.2 text-[9px] font-medium bg-amber-50 text-amber-700 border border-amber-200/80 rounded">
              Approx
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="text-right">
            <span className="font-bold text-neutral-900 text-xs tabular-nums">
              {subtotal.calories ? `${subtotal.calories} kcal` : '0 kcal'}
            </span>
            <div className="text-[10px] text-neutral-400 tabular-nums">
              P: {subtotal.protein_g || 0}g · C: {subtotal.carbs_g || 0}g · F: {subtotal.fat_g || 0}g
            </div>
          </div>

          <button
            onClick={() => onAddFood(mealKey)}
            className="px-2.5 py-1 bg-brand-forest-soft hover:bg-brand-forest/15 border border-brand-forest/20 text-brand-forest rounded-lg text-xs font-semibold transition-all flex items-center gap-1 active:scale-95"
            aria-label={`Add food to ${title}`}
          >
            + Add
          </button>
        </div>
      </div>

      {/* Entries List */}
      {entries.length === 0 ? (
        <div className="py-3 text-center text-neutral-400 text-xs italic bg-[#F8F9FA] rounded-xl border border-dashed border-app-border">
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
