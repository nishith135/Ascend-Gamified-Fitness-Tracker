import React, { useState, useEffect, useCallback } from 'react';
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
  const [dayData, setDayData] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [activeMealSlot, setActiveMealSlot] = useState('breakfast');
  const [customFoodModalOpen, setCustomFoodModalOpen] = useState(false);
  const [customFoodInitialQuery, setCustomFoodInitialQuery] = useState('');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [dayRes, histRes] = await Promise.all([
        api.getDayNutrition(selectedDate),
        api.getNutritionHistory(7),
      ]);
      setDayData(dayRes);
      setHistory(histRes || []);
    } catch (err) {
      console.error('Failed to load nutrition data:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDateChange = (daysDelta) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + daysDelta);
    setSelectedDate(current.toISOString().split('T')[0]);
  };

  const handleAddFoodClick = (mealKey) => {
    setActiveMealSlot(mealKey);
    setSearchModalOpen(true);
  };

  const handleOpenCustomFood = (initialQuery = '') => {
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

  return (
    <div className="space-y-4 pb-6 text-neutral-800">
      
      {/* ── Date Navigator Card ── */}
      <section className="app-card p-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="material-symbols-outlined text-brand-forest text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            calendar_today
          </span>
          <div className="min-w-0">
            <span className="text-xs font-bold text-neutral-900 truncate block">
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

      {loading && !dayData ? (
        <div className="py-16 text-center">
          <div className="w-8 h-8 border-3 border-brand-forest border-t-transparent rounded-full animate-spin mx-auto mb-2.5" />
          <p className="text-xs text-neutral-500">Loading daily nutrition...</p>
        </div>
      ) : (
        <>
          {/* ── Daily Totals Gauges (Purple, Yellow, Coral) ── */}
          <DailyTotalsCard
            summary={dayData?.summary}
            isLegacy={dayData?.is_legacy}
          />

          {/* ── Hydration Tracker (Azure Blue) ── */}
          <WaterReservoirCard
            waterMl={dayData?.summary?.water_ml || 0}
            waterTargetMl={dayData?.summary?.water_target_ml || 3000}
            onAddWater={handleAddWater}
          />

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

          {/* ── 7-Day Consistency Trend ── */}
          {history.length > 0 && (
            <section className="app-card p-4 space-y-3">
              <h3 className="text-xs font-semibold tracking-wider text-neutral-700 uppercase">
                7-Day Caloric Trend
              </h3>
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
                          className="w-full bg-brand-forest rounded-sm transition-all duration-300"
                          style={{ height: `${Math.max(8, height)}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-neutral-500 font-semibold block">{dayName}</span>
                      <span className="text-[9px] text-neutral-800 font-bold block tabular-nums">{cals}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      {/* ── Search Modal ── */}
      <FoodSearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        initialMeal={activeMealSlot}
        onEntryLogged={fetchData}
        onOpenCustomFood={handleOpenCustomFood}
      />

      {/* ── Custom Food Modal ── */}
      <CustomFoodModal
        isOpen={customFoodModalOpen}
        onClose={() => setCustomFoodModalOpen(false)}
        initialQuery={customFoodInitialQuery}
        onFoodCreated={async () => {
          await fetchData();
          setActiveMealSlot('breakfast');
          setSearchModalOpen(true);
        }}
      />
    </div>
  );
}
