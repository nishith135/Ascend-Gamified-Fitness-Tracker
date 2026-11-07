import React, { useState } from 'react';
import api from '../../services/api';

export default function CustomFoodModal({ isOpen, onClose, initialQuery = '', onFoodCreated }) {
  const [name, setName] = useState(initialQuery || '');
  const [brand, setBrand] = useState('');
  const [servingName, setServingName] = useState('1 serving');
  const [servingWeightG, setServingWeightG] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');

  // Optional micros toggle
  const [showMicros, setShowMicros] = useState(false);
  const [fiber, setFiber] = useState('');
  const [sodium, setSodium] = useState('');
  const [iron, setIron] = useState('');
  const [calcium, setCalcium] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Food name is required');
      return;
    }
    const weightG = parseFloat(servingWeightG);
    if (!weightG || weightG <= 0) {
      setError('Serving weight in grams is required and must be greater than 0');
      return;
    }

    try {
      setSaving(true);
      setError('');

      const payload = {
        name: name.trim(),
        brand: brand.trim(),
        serving_name: servingName.trim() || '1 serving',
        serving_weight_g: weightG,
        calories_kcal: parseFloat(calories) || 0,
        protein_g: parseFloat(protein) || 0,
        carbs_g: parseFloat(carbs) || 0,
        fat_g: parseFloat(fat) || 0,
      };

      if (showMicros) {
        if (fiber) payload.fiber_g = parseFloat(fiber);
        if (sodium) payload.sodium_mg = parseFloat(sodium);
        if (iron) payload.iron_mg = parseFloat(iron);
        if (calcium) payload.calcium_mg = parseFloat(calcium);
      }

      const res = await api.addCustomFood(payload);
      if (onFoodCreated) onFoodCreated(res);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save custom food');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-neutral-900/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-[420px] bg-white rounded-2xl shadow-2xl border border-app-border flex flex-col max-h-[90dvh] overflow-hidden text-neutral-800">
        
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-app-border bg-[#F8F9FA]">
          <div>
            <span className="text-[10px] font-semibold tracking-wider text-neutral-500 uppercase block">
              Custom Registry
            </span>
            <h2 className="text-base font-bold text-neutral-900 tracking-tight">
              Register Custom Food
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-neutral-700 hover:bg-neutral-200/50 transition-colors"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 font-medium">
              {error}
            </div>
          )}

          {/* Name & Brand */}
          <div className="space-y-2">
            <div>
              <label className="block text-[10px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">
                Food Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Homemade Protein Oats"
                className="w-full px-3 py-2 bg-[#F8F9FA] border border-app-border rounded-xl text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-brand-forest focus:ring-1 focus:ring-brand-forest text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">
                Brand / Source
              </label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Optional (e.g. MyBrand)"
                className="w-full px-3 py-2 bg-[#F8F9FA] border border-app-border rounded-xl text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-brand-forest focus:ring-1 focus:ring-brand-forest text-xs"
              />
            </div>
          </div>

          {/* Serving Sizing (Mandatory grams) */}
          <div className="p-3.5 bg-[#F8F9FA] border border-app-border rounded-xl space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-brand-forest uppercase tracking-wider">
                Serving Measure (Required)
              </span>
              <span className="text-neutral-400 text-[10px]">
                Normalizes to per-100g
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-neutral-500 text-[10px] mb-1 font-medium">
                  Measure Name
                </label>
                <input
                  type="text"
                  value={servingName}
                  onChange={(e) => setServingName(e.target.value)}
                  placeholder="e.g. 1 scoop, 1 bowl"
                  className="w-full px-2.5 py-1.5 bg-white border border-app-border rounded-lg text-neutral-900 focus:outline-none focus:border-brand-forest text-xs"
                />
              </div>
              <div>
                <label className="block text-neutral-500 text-[10px] mb-1 font-medium">
                  Weight in Grams *
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.5"
                    min="0.1"
                    required
                    value={servingWeightG}
                    onChange={(e) => setServingWeightG(e.target.value)}
                    placeholder="e.g. 40"
                    className="w-full px-2.5 py-1.5 bg-white border border-app-border rounded-lg text-neutral-900 text-right focus:outline-none focus:border-brand-forest text-xs tabular-nums"
                  />
                  <span className="text-neutral-500 font-medium">g</span>
                </div>
              </div>
            </div>
          </div>

          {/* Core Macronutrients per serving */}
          <div>
            <label className="block text-[10px] font-semibold text-neutral-600 uppercase tracking-wider mb-1.5">
              Macros Per Serving
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              <div className="p-2 bg-[#F8F9FA] border border-app-border rounded-xl">
                <span className="text-[10px] text-neutral-500 block mb-0.5 font-medium">Calories</span>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  required
                  value={calories}
                  onChange={(e) => setCalories(e.target.value)}
                  placeholder="0"
                  className="w-full bg-transparent text-neutral-900 tabular-nums font-bold text-xs focus:outline-none border-b border-neutral-300 focus:border-brand-forest"
                />
              </div>
              <div className="p-2 bg-[#F8F9FA] border border-purple-200/60 rounded-xl">
                <span className="text-[10px] text-[#7950F2] block mb-0.5 font-semibold">Protein (g)</span>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  required
                  value={protein}
                  onChange={(e) => setProtein(e.target.value)}
                  placeholder="0"
                  className="w-full bg-transparent text-neutral-900 tabular-nums font-bold text-xs focus:outline-none border-b border-purple-300 focus:border-[#7950F2]"
                />
              </div>
              <div className="p-2 bg-[#F8F9FA] border border-amber-200/60 rounded-xl">
                <span className="text-[10px] text-[#D97706] block mb-0.5 font-semibold">Carbs (g)</span>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  required
                  value={carbs}
                  onChange={(e) => setCarbs(e.target.value)}
                  placeholder="0"
                  className="w-full bg-transparent text-neutral-900 tabular-nums font-bold text-xs focus:outline-none border-b border-amber-300 focus:border-[#FAB005]"
                />
              </div>
              <div className="p-2 bg-[#F8F9FA] border border-rose-200/60 rounded-xl">
                <span className="text-[10px] text-[#FA5252] block mb-0.5 font-semibold">Fat (g)</span>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  required
                  value={fat}
                  onChange={(e) => setFat(e.target.value)}
                  placeholder="0"
                  className="w-full bg-transparent text-neutral-900 tabular-nums font-bold text-xs focus:outline-none border-b border-rose-300 focus:border-[#FA5252]"
                />
              </div>
            </div>
          </div>

          {/* Optional Micronutrients Dropdown */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowMicros(!showMicros)}
              className="text-brand-forest hover:text-brand-forest-dark font-medium text-xs flex items-center gap-1 transition-colors"
            >
              {showMicros ? '▼ Hide Micronutrients' : '▶ Add Micronutrients (Optional)'}
            </button>

            {showMicros && (
              <div className="grid grid-cols-4 gap-2 mt-2.5 p-3 bg-[#F8F9FA] rounded-xl border border-app-border animate-fade-in">
                <div>
                  <label className="text-[9px] text-neutral-500 block mb-0.5 font-medium">Fiber (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={fiber}
                    onChange={(e) => setFiber(e.target.value)}
                    placeholder="0"
                    className="w-full px-2 py-1 bg-white border border-app-border rounded-lg text-neutral-900 text-xs tabular-nums focus:outline-none focus:border-brand-forest"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-neutral-500 block mb-0.5 font-medium">Sodium (mg)</label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={sodium}
                    onChange={(e) => setSodium(e.target.value)}
                    placeholder="0"
                    className="w-full px-2 py-1 bg-white border border-app-border rounded-lg text-neutral-900 text-xs tabular-nums focus:outline-none focus:border-brand-forest"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-neutral-500 block mb-0.5 font-medium">Iron (mg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={iron}
                    onChange={(e) => setIron(e.target.value)}
                    placeholder="0"
                    className="w-full px-2 py-1 bg-white border border-app-border rounded-lg text-neutral-900 text-xs tabular-nums focus:outline-none focus:border-brand-forest"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-neutral-500 block mb-0.5 font-medium">Calcium (mg)</label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={calcium}
                    onChange={(e) => setCalcium(e.target.value)}
                    placeholder="0"
                    className="w-full px-2 py-1 bg-white border border-app-border rounded-lg text-neutral-900 text-xs tabular-nums focus:outline-none focus:border-brand-forest"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex gap-2 pt-3 border-t border-app-border">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-semibold rounded-xl text-xs transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 bg-brand-forest hover:bg-brand-forest-dark disabled:bg-neutral-200 text-white font-bold rounded-xl text-xs shadow-sm transition-all"
            >
              {saving ? 'Registering...' : 'Save Custom Food'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
