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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-xl bg-slate-900 border border-indigo-500/40 rounded-xl shadow-[0_0_25px_rgba(99,102,241,0.2)] flex flex-col max-h-[90vh] overflow-hidden text-slate-100">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <span className="text-indigo-400 font-mono text-xs tracking-widest uppercase">
              [ HUNTER FORGE ]
            </span>
            <h2 className="text-base font-bold text-white tracking-wide">
              Register Custom Food
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-rose-950/40 border border-rose-800 rounded-lg text-rose-300 font-mono">
              {error}
            </div>
          )}

          {/* Name & Brand */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-slate-400 font-mono uppercase mb-1">
                Food Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Grandma's Sambar, Combat Shake"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400 text-xs"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-mono uppercase mb-1">
                Brand / Source
              </label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Optional"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400 text-xs"
              />
            </div>
          </div>

          {/* Serving Sizing (Mandatory grams) */}
          <div className="p-4 bg-slate-950/60 border border-indigo-900/40 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-indigo-400 uppercase tracking-wider text-[11px]">
                Serving Benchmark (Required)
              </span>
              <span className="text-slate-500 text-[10px]">
                Used to compute per-100g database profile
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1">
                  Serving Measure Name
                </label>
                <input
                  type="text"
                  value={servingName}
                  onChange={(e) => setServingName(e.target.value)}
                  placeholder="e.g. 1 scoop, 1 cup, 1 bar"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-indigo-400 text-xs"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">
                  Serving Weight in Grams *
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.5"
                    min="0.1"
                    required
                    value={servingWeightG}
                    onChange={(e) => setServingWeightG(e.target.value)}
                    placeholder="e.g. 32"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-right focus:outline-none focus:border-indigo-400 text-xs font-mono"
                  />
                  <span className="text-slate-500 font-mono">g</span>
                </div>
              </div>
            </div>
          </div>

          {/* Core Macronutrients per serving */}
          <div>
            <label className="block text-slate-400 font-mono uppercase mb-2">
              Nutrients Per Serving
            </label>
            <div className="grid grid-cols-4 gap-2">
              <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-lg">
                <span className="text-[10px] text-slate-400 block mb-1">Calories (kcal)</span>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  required
                  value={calories}
                  onChange={(e) => setCalories(e.target.value)}
                  placeholder="0"
                  className="w-full bg-transparent text-white font-mono font-bold text-sm focus:outline-none border-b border-slate-700 focus:border-indigo-400"
                />
              </div>
              <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-lg">
                <span className="text-[10px] text-cyan-400 block mb-1">Protein (g)</span>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  required
                  value={protein}
                  onChange={(e) => setProtein(e.target.value)}
                  placeholder="0"
                  className="w-full bg-transparent text-white font-mono font-bold text-sm focus:outline-none border-b border-slate-700 focus:border-cyan-400"
                />
              </div>
              <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-lg">
                <span className="text-[10px] text-amber-400 block mb-1">Carbs (g)</span>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  required
                  value={carbs}
                  onChange={(e) => setCarbs(e.target.value)}
                  placeholder="0"
                  className="w-full bg-transparent text-white font-mono font-bold text-sm focus:outline-none border-b border-slate-700 focus:border-amber-400"
                />
              </div>
              <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-lg">
                <span className="text-[10px] text-rose-400 block mb-1">Fat (g)</span>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  required
                  value={fat}
                  onChange={(e) => setFat(e.target.value)}
                  placeholder="0"
                  className="w-full bg-transparent text-white font-mono font-bold text-sm focus:outline-none border-b border-slate-700 focus:border-rose-400"
                />
              </div>
            </div>
          </div>

          {/* Optional Micronutrients Dropdown */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setShowMicros(!showMicros)}
              className="text-indigo-400 hover:text-indigo-300 font-mono text-xs flex items-center gap-1.5 transition-colors"
            >
              {showMicros ? '▼ Hide Additional Nutrients' : '▶ Add Micronutrients (Optional)'}
            </button>

            {showMicros && (
              <div className="grid grid-cols-4 gap-2 mt-3 p-3 bg-slate-950 rounded-lg border border-slate-800 animate-fade-in">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Fiber (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={fiber}
                    onChange={(e) => setFiber(e.target.value)}
                    placeholder="0"
                    className="w-full px-2 py-1 bg-slate-900 border border-slate-700 rounded text-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Sodium (mg)</label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={sodium}
                    onChange={(e) => setSodium(e.target.value)}
                    placeholder="0"
                    className="w-full px-2 py-1 bg-slate-900 border border-slate-700 rounded text-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Iron (mg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={iron}
                    onChange={(e) => setIron(e.target.value)}
                    placeholder="0"
                    className="w-full px-2 py-1 bg-slate-900 border border-slate-700 rounded text-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Calcium (mg)</label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={calcium}
                    onChange={(e) => setCalcium(e.target.value)}
                    placeholder="0"
                    className="w-full px-2 py-1 bg-slate-900 border border-slate-700 rounded text-white text-xs font-mono"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 text-white font-bold rounded-lg shadow-lg shadow-indigo-900/30 transition-all uppercase tracking-wider"
            >
              {saving ? 'Registering...' : 'Register Custom Food'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

