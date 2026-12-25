import React, { useState, useEffect, useId, useLayoutEffect, useRef } from 'react';
import api from '../../services/api';

export default function FoodSearchModal({
  isOpen,
  onClose,
  selectedDate,
  initialMeal = 'breakfast',
  onEntryLogged,
  entryRecovery,
  onRetryEntryRecovery,
  onOpenCustomFood,
}) {
  const id = useId();
  const dialogRef = useRef(null);
  const searchRef = useRef(null);
  const selectedHeadingRef = useRef(null);
  const searchRequest = useRef(null);
  const savePending = useRef(false);
  const [query, setQuery] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [searching, setSearching] = useState(false);
  const results = searchResult?.foods ?? [];

  // Selected food state
  const [selectedFood, setSelectedFood] = useState(null);
  const [meal, setMeal] = useState(initialMeal);
  const [selectedPortionId, setSelectedPortionId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [grams, setGrams] = useState('');
  const [isEstimated, setIsEstimated] = useState(false);
  const [save, setSave] = useState(null);
  // A successful daily GET cannot tell us which POST created an entry.
  // Retain uncertain submissions across searches and dialog reopenings.
  const [uncertainEntries, setUncertainEntries] = useState([]);
  const entryKey = JSON.stringify([selectedDate, meal, selectedFood?.id, Number(grams)]);
  const needsConfirmation = uncertainEntries.includes(entryKey);
  const checking = entryRecovery?.failed === false;
  const submitting = save?.pending === true || checking;
  const loggingBlocked = submitting || Boolean(entryRecovery);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) setMeal(initialMeal);
  }, [initialMeal, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setSearchResult(null);
      setSelectedFood(null);
      setIsEstimated(false);
      setSearching(false);
      setError('');
    }
  }, [isOpen]);

  useLayoutEffect(() => {
    if (!isOpen) return;

    const dialog = dialogRef.current;
    const opener = document.activeElement;
    dialog.showModal();
    searchRef.current.focus();

    return () => {
      searchRequest.current = null;
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [isOpen]);

  useLayoutEffect(() => {
    selectedHeadingRef.current?.focus();
  }, [selectedFood]);

  const handleQueryChange = (e) => {
    searchRequest.current = null;
    setQuery(e.target.value);
    setSearching(false);
    setSearchResult(null);
    setSelectedFood(null);
    setError('');
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim() || searchRequest.current || savePending.current || entryRecovery) return;

    const request = { query: query.trim() };
    searchRequest.current = request;
    setSearching(true);
    setSave(null);
    setError('');
    setSelectedFood(null);
    setSearchResult(null);
    try {
      const res = await api.searchFoods(request.query);
      if (searchRequest.current === request) {
        setSearchResult({ query: request.query, foods: res.results || [] });
      }
    } catch {
      if (searchRequest.current === request) setError('Could not search the food library. Try searching again.');
    } finally {
      if (searchRequest.current === request) {
        searchRequest.current = null;
        setSearching(false);
      }
    }
  };

  const handleBackToResults = () => {
    setSelectedFood(null);
    setError('');
    searchRef.current.focus();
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
    const portion = selectedFood.portions.find((item) => String(item.id) === portionId);
    setSelectedPortionId(portion?.id ?? '');
    if (portion) setGrams(Math.round(portion.gram_weight * quantity));
    else setQuantity(1);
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
    setQuantity(1);
  };

  const handleLogFood = async () => {
    if (savePending.current || entryRecovery || needsConfirmation || !selectedFood || !selectedDate) return;

    const parsedGrams = parseFloat(grams);
    if (!parsedGrams || parsedGrams <= 0) {
      setError('Please provide a valid weight in grams');
      return;
    }

    const dialog = dialogRef.current;
    const foodName = selectedFood.name;
    const date = selectedDate;
    savePending.current = true;
    setSave({ pending: true, message: `Saving ${foodName}…` });
    setError('');
    try {
      let amountMethod = selectedPortionId ? 'portion' : 'weighed';
      if (isEstimated) {
        amountMethod = 'estimated';
      }

      await api.logFoodEntry({
        date,
        food_id: selectedFood.id,
        meal: meal,
        grams: parsedGrams,
        portion_id: selectedPortionId || null,
        quantity: selectedPortionId ? (parseFloat(quantity) || 1) : null,
        amount_method: amountMethod,
      });

    } catch (err) {
      if (err?.status >= 400 && err.status < 500) {
        const messages = Object.values(err.data ?? {}).flat().filter((value) => typeof value === 'string');
        const message = messages.join(' ') || err.message || 'Check the food entry and try again.';
        if (dialogRef.current === dialog) {
          setSave(null);
          setError(message);
        } else {
          setSave({ failed: true, message });
        }
        return;
      }

      // A newer daily reload can supersede the first GET. The page owns recovery completion.
      setUncertainEntries((entries) => [...entries, entryKey]);
      setSave({ failed: true, date, foodName, message: `Could not confirm that ${foodName} was saved.` });
      onEntryLogged?.(date, true);
      return;
    } finally {
      savePending.current = false;
    }

    setSave({ message: `${foodName} was added to your nutrition log.` });
    if (onEntryLogged) onEntryLogged(date);
    if (dialogRef.current === dialog) onClose();
  };

  const showSaveError = save?.failed && !checking;
  const saveFeedback = save && (
    <div className="space-y-2">
      <p role={showSaveError ? 'alert' : 'status'} className={showSaveError ? 'text-pretty text-xs text-rose-700' : 'text-pretty text-xs text-brand-forest'}>
        {checking ? `Checking your nutrition log for ${save.foodName}…` : save.message}
        {save.failed && save.date && !entryRecovery && ` Check your nutrition log for ${save.date} before trying again.`}
        {save.failed && entryRecovery?.failed && ` Reload the nutrition log for ${entryRecovery.date} before trying again.`}
      </p>
      {entryRecovery?.failed && (
        <button
          type="button"
          onClick={() => {
            searchRef.current?.focus();
            onRetryEntryRecovery();
          }}
          className="rounded-xl bg-brand-forest px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-forest-dark focus-visible:ring-2 focus-visible:ring-brand-forest focus-visible:ring-offset-2"
        >
          Retry
        </button>
      )}
    </div>
  );
  if (!isOpen) return saveFeedback && <div className="app-card p-3">{saveFeedback}</div>;

  return (
    // eslint-disable-next-line jsx-a11y/no-redundant-roles -- The nutrition dialog contract requires an explicit role.
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="fixed inset-0 h-dvh max-h-none w-full max-w-none items-center justify-center overflow-hidden bg-transparent p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] open:flex backdrop:bg-neutral-900/60 backdrop:backdrop-blur-sm"
    >
      <div className="relative flex max-h-full w-full max-w-[420px] flex-col overflow-hidden rounded-2xl border border-app-border bg-white text-neutral-800 shadow-2xl">
        
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-app-border bg-[#F8F9FA]">
          <div>
            <span className="text-[10px] font-semibold tracking-wider text-neutral-500 uppercase block">
              Nutrition Library
            </span>
            <h2 id={`${id}-title`} className="text-balance text-base font-bold text-neutral-900 tracking-tight">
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
          <label htmlFor={`${id}-search`} className="mb-1 block text-xs font-semibold text-neutral-700">
            Search food
          </label>
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="min-w-0 flex-1">
              <input
                ref={searchRef}
                id={`${id}-search`}
                type="text"
                value={query}
                onChange={handleQueryChange}
                placeholder="e.g. chicken, oats, whey"
                className="w-full px-3 py-2 bg-[#F8F9FA] border border-app-border rounded-xl text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-brand-forest focus:ring-1 focus:ring-brand-forest transition-colors text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={searching || loggingBlocked || !query.trim()}
              className="px-3.5 py-2 bg-brand-forest hover:bg-brand-forest-dark disabled:bg-neutral-100 disabled:text-neutral-400 text-white font-semibold rounded-xl transition-colors text-xs flex items-center gap-1 shadow-sm"
            >
              {searching ? 'Searching...' : 'Search'}
            </button>
          </form>

          {saveFeedback && <div className="mt-2">{saveFeedback}</div>}
          {error && !selectedFood && (
            <p role="alert" className="mt-2 text-pretty text-xs font-medium text-rose-700">{error}</p>
          )}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {/* Results list */}
          {!selectedFood && (
            <div>
              <p role="status" className="text-pretty text-center text-xs text-neutral-600">
                {searching && 'Searching the food library…'}
                {!searching && !loggingBlocked && !searchResult && !error && 'Enter a food name to find foods you can log.'}
                {results.length > 0 && `Found ${results.length} matches.`}
              </p>

              {searchResult && results.length === 0 && (
                <div className="text-center py-8 px-4 bg-[#F8F9FA] rounded-xl border border-app-border">
                  <p className="text-neutral-800 font-semibold text-xs mb-1">No items found matching "{searchResult.query}"</p>
                  <p className="text-[11px] text-neutral-500 mb-3">
                    You can register this food as a custom item in your library.
                  </p>
                  <button
                    onClick={() => {
                      onClose();
                      if (onOpenCustomFood) onOpenCustomFood(searchResult.query, meal);
                    }}
                    className="px-3.5 py-2 bg-brand-forest hover:bg-brand-forest-dark text-white text-xs font-semibold rounded-xl shadow-sm transition-colors"
                  >
                    + Register Custom Food
                  </button>
                </div>
              )}

              {results.length > 0 && (
                <div className="mt-2 space-y-2">
                  {results.map((food) => (
                    <button
                      key={food.id}
                      type="button"
                      aria-label={`Select ${food.name}`}
                      aria-describedby={`${food.is_custom ? `${id}-custom-${food.id} ` : ''}${id}-nutrients-${food.id}`}
                      onClick={() => handleSelectFood(food)}
                      className="flex w-full items-center justify-between rounded-xl border border-app-border bg-[#F8F9FA] p-3 text-left hover:bg-neutral-100/80 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-forest"
                    >
                      <span className="flex-1 min-w-0 pr-3">
                        <span className="flex items-center gap-1.5">
                          <span className="font-semibold text-neutral-900 text-xs truncate">
                            {food.name}
                          </span>
                          {food.is_custom && (
                            <span id={`${id}-custom-${food.id}`} className="px-1.5 py-0.2 text-[9px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 rounded">
                              CUSTOM
                            </span>
                          )}
                        </span>
                        <span id={`${id}-nutrients-${food.id}`} className="mt-0.5 block text-[11px] text-neutral-500 tabular-nums">
                          {food.calories_kcal != null ? `${food.calories_kcal} kcal` : 'Cals ?'} · P: {food.protein_g ?? '?'}g · C: {food.carbs_g ?? '?'}g · F: {food.fat_g ?? '?'}g <span className="text-neutral-400 text-[10px]">(per 100g)</span>
                        </span>
                      </span>
                      <span className="text-xs text-brand-forest font-semibold shrink-0">
                        Select →
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Food selected: Log configuration */}
          {selectedFood && (
            <div className="space-y-3.5">
              <div className="p-3.5 bg-[#F8F9FA] rounded-xl border border-app-border flex justify-between items-start">
                <div className="pr-2">
                  <span className="text-[10px] font-semibold text-brand-forest uppercase tracking-wider block">
                    Selected Food
                  </span>
                  <h3 ref={selectedHeadingRef} tabIndex={-1} className="mt-0.5 text-balance text-sm font-bold text-neutral-900">
                    {selectedFood.name}
                  </h3>
                  <p className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
                    Base: {selectedFood.calories_kcal ?? '?'} kcal · P: {selectedFood.protein_g ?? '?'}g · C: {selectedFood.carbs_g ?? '?'}g · F: {selectedFood.fat_g ?? '?'}g (per 100g)
                  </p>
                </div>
                <button
                  onClick={handleBackToResults}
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
                      aria-pressed={meal === m}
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
                  <span className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider">
                    Portion Sizing
                  </span>
                  <span className="text-xs font-semibold text-brand-forest tabular-nums">
                    Total: {grams || 0}g
                  </span>
                </div>

                {selectedFood.portions && selectedFood.portions.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label htmlFor={`${id}-portion`} className="mb-1 block text-xs font-semibold text-neutral-700">
                        Portion
                      </label>
                      <select
                        id={`${id}-portion`}
                        value={selectedPortionId}
                        onChange={(e) => handlePortionChange(e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-white border border-app-border rounded-lg text-neutral-800 text-xs focus:outline-none focus:border-brand-forest"
                      >
                        <option value="">Exact weight (g)</option>
                        {selectedFood.portions.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.description} ({p.gram_weight}g)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor={`${id}-quantity`} className="mb-1 block text-xs font-semibold text-neutral-700">
                        Quantity
                      </label>
                      <input
                        id={`${id}-quantity`}
                        type="number"
                        step="0.25"
                        min="0.1"
                        disabled={!selectedPortionId}
                        value={selectedPortionId ? quantity : ''}
                        onChange={(e) => handleQuantityChange(e.target.value)}
                        placeholder={selectedPortionId ? '1' : '—'}
                        className="w-full px-2.5 py-1.5 bg-white border border-app-border rounded-lg text-neutral-800 text-xs focus:outline-none focus:border-brand-forest text-right tabular-nums disabled:bg-neutral-100"
                      />
                    </div>
                  </div>
                )}

                {!selectedPortionId && selectedFood.portions?.length > 0 && (
                  <p className="text-pretty text-xs text-neutral-600">Choose a portion to enter a quantity.</p>
                )}
                <div className="pt-2 border-t border-neutral-200/60">
                  <label htmlFor={`${id}-grams`} className="mb-1 block text-xs font-semibold text-neutral-700">
                    Exact weight (g)
                  </label>
                  <div className="w-28">
                    <input
                      id={`${id}-grams`}
                      type="number"
                      step="1"
                      min="1"
                      value={grams}
                      onChange={(e) => handleGramsChange(e.target.value)}
                      placeholder="100"
                      className="w-full px-2 py-1 bg-white border border-app-border rounded-lg text-right text-neutral-800 text-xs focus:outline-none focus:border-brand-forest tabular-nums"
                    />
                  </div>
                </div>

                {/* Approximate Toggle */}
                <div className="pt-2 border-t border-neutral-200/60 flex items-center justify-between">
                  <div>
                    <label htmlFor={`${id}-estimated`} className="text-xs text-amber-700 font-semibold block">Estimated by eye</label>
                    <p className="text-[10px] text-neutral-500">Flag entry as an unmeasured approximation</p>
                  </div>
                  <input
                    id={`${id}-estimated`}
                    type="checkbox"
                    checked={isEstimated}
                    onChange={(e) => setIsEstimated(e.target.checked)}
                    className="w-4 h-4 rounded text-brand-forest focus:ring-brand-forest cursor-pointer"
                  />
                </div>
              </div>

              {error && (
                <p role="alert" className="text-pretty text-xs font-medium text-rose-700">{error}</p>
              )}

              {needsConfirmation && !loggingBlocked && (
                <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <p role="status" className="text-pretty text-xs text-amber-900">
                    This entry may already be saved. Check {meal} on {selectedDate} for {grams} g of {selectedFood.name} before logging it again.
                  </p>
                  <button
                    type="button"
                    className="rounded-lg border border-amber-300 bg-white px-3 py-2.5 text-xs font-semibold text-amber-900"
                    onClick={() => {
                      setUncertainEntries((entries) => entries.filter((key) => key !== entryKey));
                      setSave(null);
                    }}
                  >
                    I checked and the entry is missing
                  </button>
                </div>
              )}

              {/* Action buttons */}
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleBackToResults}
                  className="flex-1 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-semibold rounded-xl text-xs transition-colors"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleLogFood}
                  disabled={loggingBlocked || needsConfirmation || !selectedDate || !grams || parseFloat(grams) <= 0}
                  className="flex-1 py-2 bg-brand-forest hover:bg-brand-forest-dark disabled:bg-neutral-200 disabled:text-neutral-400 text-white font-bold rounded-xl text-xs shadow-sm transition-all"
                >
                  {submitting ? 'Recording...' : 'Log Food Entry'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
