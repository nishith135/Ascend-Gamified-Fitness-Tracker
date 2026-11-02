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

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 px-4 text-slate-100">
      
      {/* ── Top Header & Date Navigation ── */}
      <section className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap justify-between items-center gap-4 shadow-lg">
        <div>
          <span className="font-mono text-[10px] text-cyan-400 tracking-widest uppercase flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            SYSTEM DEPOT // PROTOCOL 001
          </span>
          <h1 className="text-xl font-black text-white tracking-wide mt-0.5">
            Nutrition & Mana Depot
          </h1>
        </div>

        {/* Date Selector */}
        <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-lg border border-slate-800 font-mono text-xs">
          <button
            onClick={() => handleDateChange(-1)}
            className="px-2.5 py-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
          >
            ◀
          </button>
          <span className="px-3 font-semibold text-cyan-300">
            {selectedDate} {isToday ? '(TODAY)' : ''}
          </span>
          <button
            onClick={() => handleDateChange(1)}
            className="px-2.5 py-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
          >
            ▶
          </button>
          {!isToday && (
            <button
              onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
              className="px-2 py-0.5 bg-slate-800 hover:bg-cyan-950 text-[10px] text-cyan-400 rounded transition-colors ml-1"
            >
              Reset
            </button>
          )}
        </div>
      </section>

      {loading && !dayData ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-mono text-slate-400">Synchronizing Hunter Provisions...</p>
        </div>
      ) : (
        <>
          {/* ── Daily Totals Gauges ── */}
          <DailyTotalsCard
            summary={dayData?.summary}
            isLegacy={dayData?.is_legacy}
          />

          {/* ── Mana Hydration Reservoir ── */}
          <WaterReservoirCard
            waterMl={dayData?.summary?.water_ml || 0}
            waterTargetMl={dayData?.summary?.water_target_ml || 3000}
            onAddWater={handleAddWater}
          />

          {/* ── Meal Logs Breakdown ── */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-xs font-bold text-slate-400 uppercase tracking-wider">
                Provisions By Meal Slot
              </h2>
              <button
                onClick={() => handleOpenCustomFood()}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 transition-colors"
              >
                + Register Custom Food
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

          {/* ── 7-Day Consistency Sparkline ── */}
          {history.length > 0 && (
            <section className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <h3 className="font-mono text-xs text-slate-400 font-bold uppercase tracking-wider mb-3">
                7-Day Caloric & Hydration Trend
              </h3>
              <div className="grid grid-cols-7 gap-2 text-center font-mono">
                {history.map((day, idx) => {
                  const dateObj = new Date(day.date);
                  const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'narrow' });
                  const isTodayCol = day.date === selectedDate;
                  const cals = day.calories || 0;
                  const height = Math.min(Math.round((cals / 2500) * 100), 100);

                  return (
                    <div
                      key={idx}
                      onClick={() => setSelectedDate(day.date)}
                      className={`cursor-pointer p-2 rounded-lg border transition-all ${
                        isTodayCol
                          ? 'bg-slate-950 border-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                          : 'bg-slate-950/40 border-slate-800/80 hover:border-slate-700'
                      }`}
                    >
                      <div className="h-16 flex flex-col justify-end items-center mb-1.5">
                        <div
                          className="w-full bg-cyan-500/70 rounded-sm transition-all duration-300"
                          style={{ height: `${Math.max(8, height)}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-slate-400 block">{dayName}</span>
                      <span className="text-[9px] text-cyan-300 font-bold block">{cals}</span>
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
        onFoodCreated={async (newFood) => {
          await fetchData();
          setActiveMealSlot('breakfast');
          setSearchModalOpen(true);
        }}
      />
    </div>
  );
}
