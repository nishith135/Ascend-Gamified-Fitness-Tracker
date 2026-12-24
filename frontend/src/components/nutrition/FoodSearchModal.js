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
      setIsEstimated(false);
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
    setIsEstimated(false);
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

  const handleQuantityChange = (qty) => {
    const val = parseFloat(qty) || 0;
    setQuantity(qty);
    if (selectedPortionId) {
      const p = selectedFood.portions.find((item) => String(item.id) === String(selectedPortionId));
      if (p) {
        setGrams(Math.round(p.gram_weight * val));
      }
    }
  };

  const handleGramsChange = (val) => {
    setGrams(val);
    setSelectedPortionId('');
  };

  const handleLogFood = async () => {
    const parsedGrams = parseFloat(grams);
    if (!parsedGrams || parsedGrams <= 0) {
      setError('Please provide a valid weight in grams');
      return;
    }

    try {
      setSubmitting(true);
      setError('');

      let amountMethod = selectedPortionId ? 'portion' : 'weighed';
      if (isEstimated) {
        amountMethod = 'estimated';
      }

      await api.logFoodEntry({
        food_id: selectedFood.id,
        meal: meal,
        grams: parsedGrams,
        portion_id: selectedPortionId || null,
        quantity: selectedPortionId ? (parseFloat(quantity) || 1) : null,
        amount_method: amountMethod,
      });

      if (onEntryLogged) onEntryLogged();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to log food entry');
    } finally {
      setSubmitting(false);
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
              Nutrition Library
            </span>
            <h2 className="text-base font-bold text-neutral-900 tracking-tight">
              Search Food Items
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-neutral-700 hover:bg-neutral-200/50 transition-colors"
            aria-label="Close food search"
          >
            ✕
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-4 border-b border-app-border bg-white">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search food (e.g. chicken, oats, whey)..."
                className="w-full px-3 py-2 bg-[#F8F9FA] border border-app-border rounded-xl text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-brand-forest focus:ring-1 focus:ring-brand-forest transition-colors text-xs"
                autoFocus
              />
            </div>
            <button
              type="submit"
              disabled={searching || !query.trim()}
              className="px-3.5 py-2 bg-brand-forest hover:bg-brand-forest-dark disabled:bg-neutral-100 disabled:text-neutral-400 text-white font-semibold rounded-xl transition-colors text-xs flex items-center gap-1 shadow-sm"
            >
              {searching ? 'Searching...' : 'Search'}
            </button>
          </form>

          {error && (
            <p className="mt-2 text-xs text-rose-600 font-medium">{error}</p>
          )}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {/* Results list */}
          {!selectedFood && (
            <div>
              {searching && (
                <div className="text-center py-10 text-neutral-400 text-xs animate-pulse">
                  Searching nutritional registry...
                </div>
              )}

              {!searching && hasSearched && results.length === 0 && (
                <div className="text-center py-8 px-4 bg-[#F8F9FA] rounded-xl border border-app-border">
                  <p className="text-neutral-800 font-semibold text-xs mb-1">No items found matching "{query}"</p>
                  <p className="text-[11px] text-neutral-500 mb-3">
                    You can register this food as a custom item in your library.
                  </p>
                  <button
                    onClick={() => {
                      onClose();
                      if (onOpenCustomFood) onOpenCustomFood(query);
                    }}
                    className="px-3.5 py-2 bg-brand-forest hover:bg-brand-forest-dark text-white text-xs font-semibold rounded-xl shadow-sm transition-colors"
                  >
                    + Register Custom Food
                  </button>
                </div>
              )}

              {!searching && results.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider mb-1">
                    Found {results.length} Matches:
                  </div>
                  {results.map((food) => (
                    <div
                      key={food.id}
                      onClick={() => handleSelectFood(food)}
                      className="p-3 bg-[#F8F9FA] hover:bg-neutral-100/80 border border-app-border rounded-xl cursor-pointer transition-all flex items-center justify-between"
                    >
                      <div className="flex-1 min-w-0 pr-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-neutral-900 text-xs truncate">
                            {food.name}
                          </span>
                          {food.is_custom && (
                            <span className="px-1.5 py-0.2 text-[9px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 rounded">
                              CUSTOM
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
                          {food.calories_kcal != null ? `${food.calories_kcal} kcal` : 'Cals ?'} · P: {food.protein_g ?? '?'}g · C: {food.carbs_g ?? '?'}g · F: {food.fat_g ?? '?'}g <span className="text-neutral-400 text-[10px]">(per 100g)</span>
                        </div>
                      </div>
                      <span className="text-xs text-brand-forest font-semibold shrink-0">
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
            <div className="space-y-3.5 animate-fade-in">
              <div className="p-3.5 bg-[#F8F9FA] rounded-xl border border-app-border flex justify-between items-start">
                <div className="pr-2">
                  <span className="text-[10px] font-semibold text-brand-forest uppercase tracking-wider block">
                    Selected Food
                  </span>
                  <h3 className="text-sm font-bold text-neutral-900 mt-0.5">
                    {selectedFood.name}
                  </h3>
                  <p className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
                    Base: {selectedFood.calories_kcal ?? '?'} kcal · P: {selectedFood.protein_g ?? '?'}g · C: {selectedFood.carbs_g ?? '?'}g · F: {selectedFood.fat_g ?? '?'}g (per 100g)
                  </p>
                </div>
                <button
                  onClick={() => setSelectedFood(null)}
                  className="text-xs text-neutral-500 hover:text-neutral-900 px-2 py-1 bg-white border border-app-border rounded-lg transition-colors shrink-0"
                >
                  Change
                </button>
              </div>

              {/* Meal Category */}
              <div>
                <label className="block text-[10px] font-semibold text-neutral-500 uppercase tracking-wider mb-1.5">
                  Meal Slot
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {['breakfast', 'lunch', 'dinner', 'snack'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMeal(m)}
                      className={`py-1.5 text-xs font-semibold rounded-lg capitalize border transition-all ${
                        meal === m
                          ? 'bg-brand-forest border-brand-forest text-white shadow-sm'
                          : 'bg-[#F8F9FA] border-app-border text-neutral-600 hover:bg-neutral-100'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Portions or Grams */}
              <div className="space-y-3 p-3.5 bg-[#F8F9FA] border border-app-border rounded-xl">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider">
                    Portion Sizing
                  </label>
                  <span className="text-xs font-semibold text-brand-forest tabular-nums">
                    Total: {grams || 0}g
                  </span>
                </div>

                {selectedFood.portions && selectedFood.portions.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <select
                        value={selectedPortionId}
                        onChange={(e) => handlePortionChange(e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-white border border-app-border rounded-lg text-neutral-800 text-xs focus:outline-none focus:border-brand-forest"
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
                        className="w-full px-2.5 py-1.5 bg-white border border-app-border rounded-lg text-neutral-800 text-xs focus:outline-none focus:border-brand-forest text-right tabular-nums"
                      />
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-neutral-200/60 flex items-center justify-between gap-4">
                  <span className="text-xs text-neutral-500">Or exact weight:</span>
                  <div className="flex items-center gap-1.5 w-28">
                    <input
                      type="number"
                      step="1"
                      min="1"
                      value={grams}
                      onChange={(e) => handleGramsChange(e.target.value)}
                      placeholder="Grams"
                      className="w-full px-2 py-1 bg-white border border-app-border rounded-lg text-right text-neutral-800 text-xs focus:outline-none focus:border-brand-forest tabular-nums"
                    />
                    <span className="text-xs text-neutral-500 font-medium">g</span>
                  </div>
                </div>

                {/* Approximate Toggle */}
                <div className="pt-2 border-t border-neutral-200/60 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-amber-700 font-semibold block">Estimated by eye</span>
                    <p className="text-[10px] text-neutral-500">Flag entry as an unmeasured approximation</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={isEstimated}
                    onChange={(e) => setIsEstimated(e.target.checked)}
                    className="w-4 h-4 rounded text-brand-forest focus:ring-brand-forest cursor-pointer"
                  />
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedFood(null)}
                  className="flex-1 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-semibold rounded-xl text-xs transition-colors"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleLogFood}
                  disabled={submitting || !grams || parseFloat(grams) <= 0}
                  className="flex-1 py-2 bg-brand-forest hover:bg-brand-forest-dark disabled:bg-neutral-200 disabled:text-neutral-400 text-white font-bold rounded-xl text-xs shadow-sm transition-all"
                >
                  {submitting ? 'Recording...' : 'Log Food Entry'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
