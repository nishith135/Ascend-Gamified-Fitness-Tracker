import React, { useState, useEffect, useCallback, useRef } from 'react';
import api from '../services/api';
import DailyTotalsCard from '../components/nutrition/DailyTotalsCard';
import MealSection from '../components/nutrition/MealSection';
import Core10Card from '../components/nutrition/Core10Card';
import WaterReservoirCard from '../components/nutrition/WaterReservoirCard';
import FoodSearchModal from '../components/nutrition/FoodSearchModal';
import CustomFoodModal from '../components/nutrition/CustomFoodModal';

export default function NutritionPage() {
  const [selectedDate, setSelectedDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [nutrition, setNutrition] = useState(null);
  const [entryRecovery, setEntryRecovery] = useState(null);
  const activeLoads = useRef(null);
  const pendingRecovery = useRef(null);
  const dateLabelRef = useRef(null);
  const historyHeadingRef = useRef(null);
  const selectedNutrition = nutrition?.date === selectedDate ? nutrition : null;
  const day = selectedNutrition?.day;
  const dayData = day?.data;
  const loading = day?.loading ?? true;
  const loadError = day?.error;
  const trend = selectedNutrition?.history;
  const history = trend?.data ?? [];

  // Modals state
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [activeMealSlot, setActiveMealSlot] = useState('breakfast');
  const [customFoodModalOpen, setCustomFoodModalOpen] = useState(false);
  const [customFoodInitialQuery, setCustomFoodInitialQuery] = useState('');

  const fetchSection = useCallback(async (section, requestedDate) => {
    const active = activeLoads.current;
    if (!active) return;

    const date = requestedDate ?? active.date;
    const request = Symbol();
    const visible = date === active.date;
    if (visible) active[section] = request;
    const recovery = section === 'day' && pendingRecovery.current?.date === date
      ? pendingRecovery.current
      : null;
    if (recovery) {
      recovery.request = request;
      setEntryRecovery({ date, failed: false });
    }

    const updateSection = (next) => {
      if (!visible || activeLoads.current !== active || active[section] !== request) return;

      setNutrition((previous) => {
        const current = previous?.date === date ? previous : { date };
        return { ...current, [section]: { ...current[section], ...next } };
      });
    };
    const finishRecovery = (failed) => {
      if (!activeLoads.current || !recovery || pendingRecovery.current !== recovery || recovery.request !== request) return;

      if (!failed) pendingRecovery.current = null;
      setEntryRecovery(failed ? { date, failed: true } : null);
    };

    updateSection({ loading: true, error: false });
    try {
      const data = await (section === 'day' ? api.getDayNutrition(date) : api.getNutritionHistory(7));
      updateSection({ data, loading: false });
      finishRecovery(!data?.summary);
    } catch {
      updateSection({ loading: false, error: true });
      finishRecovery(true);
    }
  }, []);

  const fetchData = useCallback((date) => {
    fetchSection('history');
    return fetchSection('day', date);
  }, [fetchSection]);

  const handleEntryLogged = (date, needsRecovery = false) => {
    if (needsRecovery) pendingRecovery.current = { date };
    return fetchData(date);
  };

  useEffect(() => {
    activeLoads.current = { date: selectedDate };
    fetchData();
    return () => {
      activeLoads.current = null;
    };
  }, [selectedDate, fetchData]);

  const handleDateChange = (daysDelta) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + daysDelta);
    setSelectedDate(current.toISOString().split('T')[0]);
  };

  const handleAddFoodClick = (mealKey) => {
    setActiveMealSlot(mealKey);
    setSearchModalOpen(true);
  };

  const handleOpenCustomFood = (initialQuery = '', meal = 'breakfast') => {
    setActiveMealSlot(meal);
    setCustomFoodInitialQuery(initialQuery);
    setCustomFoodModalOpen(true);
  };

  const handleUpdateEntry = async (entryId, updateData) => {
    await api.updateFoodEntry(entryId, updateData);
    await fetchData();
  };

  const handleDeleteEntry = async (entryId) => {
    await api.deleteFoodEntry(entryId);
    await fetchData();
  };

  const handleAddWater = async (amountMl) => {
    await api.logWater(amountMl, selectedDate);
    await fetchData();
  };

  const isToday = selectedDate === new Date().toISOString().split('T')[0];

  // Human friendly date label
  const formattedDate = new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const summary = dayData?.summary;

  return (
    <div className="space-y-4 pb-6 text-neutral-800">
      
      {/* ── Date Navigator Card ── */}
      <section className="app-card p-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="material-symbols-outlined text-brand-forest text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            calendar_today
          </span>
          <div className="min-w-0">
            <span ref={dateLabelRef} tabIndex={-1} className="text-xs font-bold text-neutral-900 truncate block">
              {formattedDate}
            </span>
            {isToday && (
              <span className="text-[10px] font-semibold text-brand-forest tracking-wider uppercase">
                Today's Log
              </span>
            )}
          </div>
        </div>

        {/* Date Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => handleDateChange(-1)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
            title="Previous Day"
            aria-label="Previous Day"
          >
            ◀
          </button>
          {!isToday && (
            <button
              onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
              className="px-2 py-1 bg-brand-forest-soft hover:bg-brand-forest/15 text-[11px] font-semibold text-brand-forest rounded-md transition-colors"
            >
              Today
            </button>
          )}
          <button
            onClick={() => handleDateChange(1)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
            title="Next Day"
            aria-label="Next Day"
          >
            ▶
          </button>
        </div>
      </section>

      {/* ── Search Modal and Save Status ── */}
      <FoodSearchModal
        isOpen={searchModalOpen}
        selectedDate={selectedDate}
        onClose={() => setSearchModalOpen(false)}
        initialMeal={activeMealSlot}
        onEntryLogged={handleEntryLogged}
        entryRecovery={entryRecovery}
        onRetryEntryRecovery={() => {
          if (!searchModalOpen) dateLabelRef.current.focus({ preventScroll: true });
          fetchSection('day', entryRecovery.date);
        }}
        onOpenCustomFood={handleOpenCustomFood}
      />

      {loading && (
        <p role="status" className="app-card p-4 text-pretty text-xs text-neutral-600">
          Loading daily nutrition…
        </p>
      )}

      {loadError && (
        <div className="app-card flex flex-wrap items-center justify-between gap-3 p-4">
          <p role="alert" className="text-pretty text-xs font-medium text-rose-700">
            Could not load nutrition for {formattedDate}. {summary && 'Showing the last loaded values. '}
            {entryRecovery?.date !== selectedDate && 'Retry to reload your daily log.'}
          </p>
          {entryRecovery?.date !== selectedDate && (
            <button
              type="button"
              onClick={() => {
                dateLabelRef.current.focus({ preventScroll: true });
                fetchSection('day');
              }}
              className="rounded-xl bg-brand-forest px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-forest-dark focus-visible:ring-2 focus-visible:ring-brand-forest focus-visible:ring-offset-2"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {!loading && !loadError && !summary && (
        <p role="status" className="app-card p-4 text-pretty text-xs text-neutral-600">
          No nutrition data is available for {formattedDate}. Choose another date to view its log.
        </p>
      )}

      {summary && (
        <>
          {/* ── Daily Totals Gauges (Purple, Yellow, Coral) ── */}
          <DailyTotalsCard
            summary={summary}
            isLegacy={dayData.is_legacy}
          />

          {/* ── Hydration Tracker (Azure Blue) ── */}
          {summary.water_ml != null && summary.water_target_ml != null && (
            <WaterReservoirCard
              waterMl={summary.water_ml}
              waterTargetMl={summary.water_target_ml}
              onAddWater={handleAddWater}
            />
          )}

          {/* ── Meal Logs Breakdown (Single Column Mobile) ── */}
          <section className="space-y-3">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-xs font-semibold tracking-wider text-neutral-700 uppercase">
                Meals Breakdown
              </h2>
              <button
                onClick={() => handleOpenCustomFood()}
                className="text-xs text-brand-forest hover:text-brand-forest-dark font-semibold flex items-center gap-1 transition-colors"
              >
                + Custom Food
              </button>
            </div>

            <div className="space-y-3">
              <MealSection
                title="Breakfast"
                mealKey="breakfast"
                mealData={dayData?.meals?.breakfast}
                onAddFood={handleAddFoodClick}
                onUpdateEntry={handleUpdateEntry}
                onDeleteEntry={handleDeleteEntry}
              />
              <MealSection
                title="Lunch"
                mealKey="lunch"
                mealData={dayData?.meals?.lunch}
                onAddFood={handleAddFoodClick}
                onUpdateEntry={handleUpdateEntry}
                onDeleteEntry={handleDeleteEntry}
              />
              <MealSection
                title="Dinner"
                mealKey="dinner"
                mealData={dayData?.meals?.dinner}
                onAddFood={handleAddFoodClick}
                onUpdateEntry={handleUpdateEntry}
                onDeleteEntry={handleDeleteEntry}
              />
              <MealSection
                title="Snack"
                mealKey="snack"
                mealData={dayData?.meals?.snack}
                onAddFood={handleAddFoodClick}
                onUpdateEntry={handleUpdateEntry}
                onDeleteEntry={handleDeleteEntry}
              />
            </div>
          </section>

          {/* ── Core 10 Micronutrients & Limits ── */}
          <Core10Card coreNutrients={dayData?.core_nutrients} />
        </>
      )}

      {/* ── 7-Day Consistency Trend ── */}
      <section className="app-card p-4 space-y-3">
        <h3 ref={historyHeadingRef} tabIndex={-1} className="text-balance text-xs font-semibold tracking-wider text-neutral-700 uppercase">
          7-Day Caloric Trend
        </h3>
        {trend?.loading && (
          <p role="status" className="text-pretty text-xs text-neutral-600">Loading nutrition history…</p>
        )}
        {trend?.error && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p role="alert" className="text-pretty text-xs font-medium text-rose-700">
              Could not load the 7-day caloric trend. {history.length > 0 && 'Showing the last loaded trend.'}
            </p>
            <button
              type="button"
              onClick={() => {
                historyHeadingRef.current.focus({ preventScroll: true });
                fetchSection('history');
              }}
              className="rounded-xl bg-brand-forest px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-forest-dark focus-visible:ring-2 focus-visible:ring-brand-forest focus-visible:ring-offset-2"
            >
              Retry history
            </button>
          </div>
        )}
        {trend && !trend.loading && !trend.error && history.length === 0 && (
          <p className="text-pretty text-xs text-neutral-600">Log food to start seeing your caloric trend.</p>
        )}
        {history.length > 0 && (
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {history.map((day, idx) => {
              const dateObj = new Date(day.date + 'T00:00:00');
              const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'narrow' });
              const isTodayCol = day.date === selectedDate;
              const cals = day.calories || 0;
              const height = Math.min(Math.round((cals / 2500) * 100), 100);

              return (
                <div
                  key={idx}
                  onClick={() => setSelectedDate(day.date)}
                  className={`cursor-pointer p-1.5 rounded-xl border transition-all ${
                    isTodayCol
                      ? 'bg-brand-forest-soft border-brand-forest/40 shadow-sm'
                      : 'bg-[#F8F9FA] border-app-border hover:bg-neutral-100'
                  }`}
                  title={`${day.date}: ${cals} kcal`}
                >
                  <div className="h-14 flex flex-col justify-end items-center mb-1">
                    <div
                      className="w-full bg-brand-forest rounded-sm"
                      style={{ height: `${Math.max(8, height)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-neutral-500 font-semibold block">{dayName}</span>
                  <span className="text-[9px] text-neutral-800 font-bold block tabular-nums">{cals}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ── Custom Food Modal ── */}
      <CustomFoodModal
        isOpen={customFoodModalOpen}
        onClose={() => setCustomFoodModalOpen(false)}
        initialQuery={customFoodInitialQuery}
        onFoodCreated={async () => {
          await fetchData();
          setSearchModalOpen(true);
        }}
      />
    </div>
  );
}
