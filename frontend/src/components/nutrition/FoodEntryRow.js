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
    <div className="py-2.5 px-3 bg-slate-950/40 hover:bg-slate-900/50 border border-slate-800/80 rounded-lg flex items-center justify-between text-xs transition-colors">
      <div className="flex-1 min-w-0 pr-3">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-200 truncate">
            {entry.food_name}
          </span>
          {entry.is_approximate && (
            <span className="px-1.5 py-0.2 text-[9px] font-mono bg-amber-950/80 text-amber-300 border border-amber-600/50 rounded">
              APPROXIMATE
            </span>
          )}
        </div>

        <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
          {editing ? (
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min="1"
                step="1"
                value={grams}
                onChange={(e) => setGrams(e.target.value)}
                className="w-16 px-1.5 py-0.5 bg-slate-900 border border-cyan-500 rounded text-right text-white font-mono"
              />
              <span className="text-slate-500">g</span>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-2 py-0.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded font-bold"
              >
                ✓
              </button>
              <button
                onClick={() => { setEditing(false); setGrams(entry.grams); }}
                className="px-1.5 py-0.5 text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>
          ) : (
            <span>
              {entry.portion_description ? `${entry.quantity || 1} × ${entry.portion_description} (${entry.grams}g)` : `${entry.grams}g`}
            </span>
          )}
          <span className="text-slate-600">•</span>
          <span className="text-cyan-300 font-mono">
            {nutrients.calories_kcal != null ? `${nutrients.calories_kcal} kcal` : 'Cals ?'}
          </span>
          <span className="text-slate-500 hidden sm:inline">
            (P: {nutrients.protein_g ?? '?'}g | C: {nutrients.carbs_g ?? '?'}g | F: {nutrients.fat_g ?? '?'}g)
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {!editing && (
          <button
            onClick={() => setEditing(true)}
            className="p-1 text-slate-500 hover:text-cyan-400 rounded transition-colors"
            title="Edit weight"
          >
            ✎
          </button>
        )}
        <button
          onClick={handleDelete}
          className="p-1 text-slate-500 hover:text-rose-400 rounded transition-colors"
          title="Delete entry"
        >
          🗑
        </button>
      </div>
    </div>
  );
}

