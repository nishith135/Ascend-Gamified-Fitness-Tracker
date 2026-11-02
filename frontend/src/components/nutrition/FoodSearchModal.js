import React, { useState, useEffect } from 'react';
import api from '../../services/api';

export default function FoodSearchModal({
  isOpen,
  onClose,
  initialMeal = 'breakfast',
  onEntryLogged,
  onOpenCustomFood,
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Selected food state
  const [selectedFood, setSelectedFood] = useState(null);
  const [meal, setMeal] = useState(initialMeal);
  const [selectedPortionId, setSelectedPortionId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [grams, setGrams] = useState('');
  const [isEstimated, setIsEstimated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMeal(initialMeal);
  }, [initialMeal]);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setResults([]);
      setSelectedFood(null);
      setHasSearched(false);
      setError('');
    }
  }, [isOpen]);

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    try {
      setSearching(true);
      setError('');
      setSelectedFood(null);
      const res = await api.searchFoods(query.trim());
      setResults(res.results || []);
      setHasSearched(true);
    } catch (err) {
      setError(err.message || 'Search failed');
    } finally {
      setSearching(false);
    }
  };

  const handleSelectFood = (food) => {
    setSelectedFood(food);
    if (food.portions && food.portions.length > 0) {
      setSelectedPortionId(food.portions[0].id);
      setQuantity(1);
      setGrams(food.portions[0].gram_weight);
    } else {
      setSelectedPortionId('');
      setQuantity(1);
      setGrams(100);
    }
  };

  const handlePortionChange = (portionId) => {
    setSelectedPortionId(portionId);
    if (portionId) {
      const p = selectedFood.portions.find((item) => String(item.id) === String(portionId));
      if (p) {
        setGrams(Math.round(p.gram_weight * quantity));
      }
    }
  };

  const handleQuantityChange = (newQty) => {
    const q = parseFloat(newQty) || 0;
    setQuantity(q);
    if (selectedPortionId) {
      const p = selectedFood.portions.find((item) => String(item.id) === String(selectedPortionId));
      if (p) {
        setGrams(Math.round(p.gram_weight * q));
      }
    }
  };

  const handleGramsChange = (newGrams) => {
    setGrams(newGrams);
    setSelectedPortionId(''); // Manual gram override
  };

  const handleLogFood = async () => {
    if (!selectedFood) return;

    try {
      setSubmitting(true);
      setError('');

      const payload = {
        food_id: selectedFood.id,
        meal: meal,
        amount_method: isEstimated ? 'estimated' : (selectedPortionId ? 'portion' : 'weighed'),
      };

      if (selectedPortionId) {
        payload.portion_id = selectedPortionId;
        payload.quantity = quantity;
      } else {
        payload.grams = parseFloat(grams) || 100;
      }

      await api.createFoodEntry(payload);
      if (onEntryLogged) onEntryLogged();
      onClose();
    } catch (err) {
      setError(err.message || (err.data && JSON.stringify(err.data)) || 'Failed to log food');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-cyan-500/40 rounded-xl shadow-[0_0_25px_rgba(6,182,212,0.15)] flex flex-col max-h-[90vh] overflow-hidden text-slate-100">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <span className="text-cyan-400 font-mono text-sm tracking-widest uppercase">
              [ SYSTEM DATABASE ]
            </span>
            <h2 className="text-lg font-bold text-white tracking-wide">
              Locate Provision
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-6 border-b border-slate-800 bg-slate-900/50">
          <form onSubmit={handleSearch} className="flex gap-3">
            <div className="relative flex-1">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search food by name (e.g. chicken breast, bannana, whey)..."
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-colors text-sm"
                autoFocus
              />
            </div>
            <button
              type="submit"
              disabled={searching || !query.trim()}
              className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-semibold rounded-lg transition-colors text-sm flex items-center gap-2 shadow-lg shadow-cyan-900/20"
            >
              {searching ? 'Scanning...' : 'Search'}
            </button>
          </form>

          {error && (
            <p className="mt-2 text-xs text-rose-400 font-mono">{error}</p>
          )}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Results list */}
          {!selectedFood && (
            <div>
              {searching && (
                <div className="text-center py-12 text-slate-400 text-sm animate-pulse">
                  Scanning nutritional registry...
                </div>
              )}

              {!searching && hasSearched && results.length === 0 && (
                <div className="text-center py-10 px-4 bg-slate-950/40 rounded-xl border border-slate-800/80">
                  <p className="text-slate-300 font-medium mb-1">No items found matching "{query}"</p>
                  <p className="text-xs text-slate-500 mb-4">
                    The item was anonymously registered as missing to guide future updates.
                  </p>
                  <button
                    onClick={() => {
                      onClose();
                      if (onOpenCustomFood) onOpenCustomFood(query);
                    }}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg shadow-md transition-colors"
                  >
                    + Register Custom Food
                  </button>
                </div>
              )}

              {!searching && results.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs text-slate-400 uppercase font-mono tracking-wider mb-2">
                    Found {results.length} Matches:
                  </div>
                  {results.map((food) => (
                    <div
                      key={food.id}
                      onClick={() => handleSelectFood(food)}
                      className="p-3 bg-slate-950/60 hover:bg-cyan-950/30 border border-slate-800 hover:border-cyan-500/40 rounded-lg cursor-pointer transition-all flex items-center justify-between"
                    >
                      <div className="flex-1 min-w-0 pr-4">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-200 text-sm truncate">
                            {food.name}
                          </span>
                          {food.is_custom && (
                            <span className="px-1.5 py-0.5 text-[10px] font-mono bg-indigo-950 text-indigo-400 border border-indigo-700/50 rounded">
                              USER
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {food.calories_kcal != null ? `${food.calories_kcal} kcal` : 'Cals ?'} | P: {food.protein_g ?? '?'}g | C: {food.carbs_g ?? '?'}g | F: {food.fat_g ?? '?'}g <span className="text-slate-500 text-[10px]">(per 100g)</span>
                        </div>
                      </div>
                      <span className="text-xs text-cyan-400 font-semibold shrink-0">
                        Select →
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Food selected: Log configuration */}
          {selectedFood && (
            <div className="space-y-5 animate-fade-in">
              <div className="p-4 bg-slate-950 rounded-xl border border-cyan-500/30 flex justify-between items-start">
                <div>
                  <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider">
                    Target Food Selected
                  </span>
                  <h3 className="text-base font-bold text-white mt-0.5">
                    {selectedFood.name}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Base: {selectedFood.calories_kcal ?? '?'} kcal | P: {selectedFood.protein_g ?? '?'}g | C: {selectedFood.carbs_g ?? '?'}g | F: {selectedFood.fat_g ?? '?'}g (per 100g)
                  </p>
                </div>
                <button
                  onClick={() => setSelectedFood(null)}
                  className="text-xs text-slate-400 hover:text-white px-2 py-1 bg-slate-800 rounded transition-colors"
                >
                  Change
                </button>
              </div>

              {/* Meal Category */}
              <div>
                <label className="block text-xs font-mono text-slate-400 uppercase mb-1.5">
                  Meal Slot
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {['breakfast', 'lunch', 'dinner', 'snack'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMeal(m)}
                      className={`py-2 text-xs font-semibold rounded-lg capitalize border transition-all ${
                        meal === m
                          ? 'bg-cyan-950 border-cyan-400 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Portions or Grams */}
              <div className="space-y-3 p-4 bg-slate-950/70 border border-slate-800 rounded-xl">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-mono text-slate-400 uppercase">
                    Portion Sizing
                  </label>
                  <span className="text-xs text-cyan-400 font-mono">
                    Total: {grams || 0}g
                  </span>
                </div>

                {selectedFood.portions && selectedFood.portions.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <select
                        value={selectedPortionId}
                        onChange={(e) => handlePortionChange(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-cyan-400"
                      >
                        {selectedFood.portions.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.description} ({p.gram_weight}g)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <input
                        type="number"
                        step="0.25"
                        min="0.1"
                        value={quantity}
                        onChange={(e) => handleQuantityChange(e.target.value)}
                        placeholder="Qty"
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-900 flex items-center justify-between gap-4">
                  <span className="text-xs text-slate-400">Or exact weight:</span>
                  <div className="flex items-center gap-1.5 w-32">
                    <input
                      type="number"
                      step="1"
                      min="1"
                      value={grams}
                      onChange={(e) => handleGramsChange(e.target.value)}
                      placeholder="Grams"
                      className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded text-right text-white text-xs focus:outline-none focus:border-cyan-400 font-mono"
                    />
                    <span className="text-xs text-slate-500 font-mono">g</span>
                  </div>
                </div>

                {/* Approximate Toggle (US3) */}
                <div className="pt-2 border-t border-slate-900 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-amber-300 font-medium">Estimated by eye</span>
                    <p className="text-[10px] text-slate-500">Flag this entry as an unmeasured approximation</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={isEstimated}
                    onChange={(e) => setIsEstimated(e.target.checked)}
                    className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-amber-500 focus:ring-amber-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedFood(null)}
                  className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-lg text-xs transition-colors"
                >
                  Back to Results
                </button>
                <button
                  type="button"
                  onClick={handleLogFood}
                  disabled={submitting || !grams || parseFloat(grams) <= 0}
                  className="flex-1 py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 text-white font-bold rounded-lg text-xs shadow-lg shadow-cyan-900/30 transition-all uppercase tracking-wider"
                >
                  {submitting ? 'Recording...' : 'Record to Hunter Log'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

