import React, { useState } from 'react';

export default function FoodEntryRow({ entry, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [grams, setGrams] = useState(entry.grams);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const parsed = parseFloat(grams);
    if (!parsed || parsed <= 0) return;
    try {
      setSaving(true);
      await onUpdate(entry.id, { grams: parsed });
      setEditing(false);
    } catch (err) {
      console.error('Failed to update entry:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm(`Remove ${entry.food_name} from log?`)) {
      await onDelete(entry.id);
    }
  };

  const nutrients = entry.nutrients || {};

  return (
    <div className="py-2.5 px-3 bg-[#F8F9FA] hover:bg-neutral-100/70 border border-app-border rounded-xl flex items-center justify-between text-xs transition-colors">
      <div className="flex-1 min-w-0 pr-2.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-semibold text-neutral-900 truncate">
            {entry.food_name}
          </span>
          {entry.is_approximate && (
            <span className="px-1.5 py-0.2 text-[9px] font-medium bg-amber-50 text-amber-700 border border-amber-200/80 rounded">
              Approx
            </span>
          )}
        </div>

        <div className="text-[11px] text-neutral-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
          {editing ? (
            <div className="flex items-center gap-1.5 my-0.5">
              <input
                type="number"
                min="1"
                step="1"
                value={grams}
                onChange={(e) => setGrams(e.target.value)}
                className="w-16 px-1.5 py-0.5 bg-white border border-brand-forest rounded text-right text-neutral-900 font-mono text-xs focus:outline-none focus:ring-1 focus:ring-brand-forest"
                aria-label="Weight in grams"
              />
              <span className="text-neutral-500 font-medium">g</span>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-2 py-0.5 bg-brand-forest hover:bg-brand-forest-dark text-white rounded font-bold text-xs"
                title="Save changes"
              >
                ✓
              </button>
              <button
                onClick={() => { setEditing(false); setGrams(entry.grams); }}
                className="px-1.5 py-0.5 text-neutral-400 hover:text-neutral-700"
                title="Cancel"
              >
                ✕
              </button>
            </div>
          ) : (
            <span className="tabular-nums">
              {entry.portion_description ? `${entry.quantity || 1} × ${entry.portion_description} (${entry.grams}g)` : `${entry.grams}g`}
            </span>
          )}
          <span className="text-neutral-300">•</span>
          <span className="font-semibold text-neutral-800 tabular-nums">
            {nutrients.calories_kcal != null ? `${nutrients.calories_kcal} kcal` : 'Cals ?'}
          </span>
          <span className="text-neutral-400 hidden xs:inline tabular-nums">
            (P: {nutrients.protein_g ?? '?'}g · C: {nutrients.carbs_g ?? '?'}g · F: {nutrients.fat_g ?? '?'}g)
          </span>
        </div>
      </div>

      <div className="flex items-center gap-0.5 shrink-0">
        {!editing && (
          <button
            onClick={() => setEditing(true)}
            className="w-7 h-7 flex items-center justify-center text-neutral-400 hover:text-brand-forest hover:bg-neutral-200/50 rounded-lg transition-colors"
            title="Edit weight"
            aria-label={`Edit weight for ${entry.food_name}`}
          >
            ✎
          </button>
        )}
        <button
          onClick={handleDelete}
          className="w-7 h-7 flex items-center justify-center text-neutral-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
          title="Delete entry"
          aria-label={`Delete entry ${entry.food_name}`}
        >
          🗑
        </button>
      </div>
    </div>
  );
}
