import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const MUSCLE_CHIPS = [
  { value: '', label: 'ALL' },
  { value: 'chest', label: 'CHEST' },
  { value: 'back', label: 'BACK' },
  { value: 'shoulders', label: 'SHOULDERS' },
  { value: 'legs', label: 'LEGS' },
  { value: 'arms', label: 'ARMS' },
  { value: 'core', label: 'CORE' },
  { value: 'cardio', label: 'CARDIO' },
  { value: 'flexibility', label: 'FLEX' },
];

const CATEGORY_CHIPS = [
  { value: '', label: 'ALL' },
  { value: 'strength', label: 'STRENGTH' },
  { value: 'cardio', label: 'CARDIO' },
  { value: 'stretching', label: 'STRETCH' },
  { value: 'plyometrics', label: 'PLYO' },
  { value: 'powerlifting', label: 'POWERLIFT' },
];

const MECHANIC_CHIPS = [
  { value: '', label: 'ALL' },
  { value: 'compound', label: 'COMPOUND' },
  { value: 'isolation', label: 'ISOLATION' },
];

const FORCE_CHIPS = [
  { value: '', label: 'ALL' },
  { value: 'push', label: 'PUSH' },
  { value: 'pull', label: 'PULL' },
  { value: 'static', label: 'STATIC' },
];

export default function ExerciseLibraryPage() {
  const navigate = useNavigate();

  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [muscleGroup, setMuscleGroup] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [mechanicFilter, setMechanicFilter] = useState('');
  const [forceFilter, setForceFilter] = useState('');
  const [activeCardId, setActiveCardId] = useState(null);
  const [inspectExercise, setInspectExercise] = useState(null);
  const [showMatrix, setShowMatrix] = useState(false);
  const [totalCount, setTotalCount] = useState(0);

  // Fetch exercises from backend with active filters
  useEffect(() => {
    let isMounted = true;
    const fetchExercises = async () => {
      setLoading(true);
      try {
        const params = {};
        if (search.trim()) params.search = search.trim();
        if (muscleGroup) params.muscle_group = muscleGroup;
        if (categoryFilter) params.category = categoryFilter;
        if (mechanicFilter) params.mechanic = mechanicFilter;
        if (forceFilter) params.force = forceFilter;

        const data = await api.getExercises(params);
        if (isMounted) {
          const list = data.results || (Array.isArray(data) ? data : []);
          setExercises(list);
          setTotalCount(data.count !== undefined ? data.count : list.length);
          setActiveCardId((prev) => (prev || (list.length > 0 ? list[0].id : null)));
        }
      } catch (err) {
        console.error('Failed to load exercise codex:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    const debounce = setTimeout(fetchExercises, 250);
    return () => {
      isMounted = false;
      clearTimeout(debounce);
    };
  }, [search, muscleGroup, categoryFilter, mechanicFilter, forceFilter]);

  // Lock body scroll while inspect modal is open
  useEffect(() => {
    if (inspectExercise) {
      const orig = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = orig;
      };
    }
  }, [inspectExercise]);

  // Compute exercise rank / tier
  const getExerciseRank = (ex) => {
    if (ex.level) {
      if (ex.level.toLowerCase() === 'expert') return 'S-Tier';
      if (ex.level.toLowerCase() === 'intermediate') return 'A-Tier';
      return 'B-Tier';
    }
    const maxStat = Math.max(
      ex.stat_str || 0,
      ex.stat_vit || 0,
      ex.stat_agi || 0,
      ex.stat_end || 0
    );
    if (maxStat >= 1.5) return 'S-Tier';
    if (maxStat >= 1.0) return 'A-Tier';
    return 'B-Tier';
  };

  // Compute dynamic XP reward for completing the exercise
  const getXpBounty = (ex) => {
    const statSum =
      (ex.stat_str || 0) +
      (ex.stat_vit || 0) +
      (ex.stat_agi || 0) +
      (ex.stat_end || 0) +
      (ex.stat_flx || 0);
    if (statSum > 0) {
      return Math.round(90 + statSum * 45);
    }
    return 100;
  };

  // Format stat multiplier badges
  const getStatAllocations = (ex) => {
    const list = [];
    if (ex.stat_str > 0) list.push({ name: 'STR', val: ex.stat_str });
    if (ex.stat_end > 0) list.push({ name: 'END', val: ex.stat_end });
    if (ex.stat_vit > 0) list.push({ name: 'VIT', val: ex.stat_vit });
    if (ex.stat_agi > 0) list.push({ name: 'AGI', val: ex.stat_agi });
    if (ex.stat_flx > 0) list.push({ name: 'FLX', val: ex.stat_flx });
    if (ex.stat_per > 0) list.push({ name: 'PER', val: ex.stat_per });

    if (list.length === 0 && ex.default_stat) {
      list.push({ name: ex.default_stat, val: 1.0 });
    }
    return list.slice(0, 3);
  };

  return (
    <div className="space-y-4 pb-6 text-neutral-800">
      {/* ── Search & Filter Controls ── */}
      <section aria-label="Search and Filters" className="space-y-3">
        {/* Search Bar */}
        <div className="relative">
          <span className="material-symbols-outlined absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-400 text-[18px]">
            search
          </span>
          <input
            className="w-full pl-9 pr-9 py-2.5 bg-white border border-app-border rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-brand-forest focus:ring-1 focus:ring-brand-forest transition-colors shadow-card-subtle font-sans"
            placeholder="Search exercises by name, muscle, equipment..."
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search ? (
            <button
              onClick={() => setSearch('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-neutral-400 hover:text-neutral-700"
              aria-label="Clear search"
            >
              ✕
            </button>
          ) : (
            <button
              onClick={() => setShowMatrix(!showMatrix)}
              className={`absolute inset-y-0 right-0 pr-3 flex items-center transition-colors ${
                showMatrix ? 'text-brand-forest' : 'text-neutral-400 hover:text-neutral-600'
              }`}
              title="Toggle Advanced Filters"
              aria-label="Toggle Advanced Filters"
            >
              <span className="material-symbols-outlined text-[18px]">tune</span>
            </button>
          )}
        </div>

        {/* Primary Muscle Group Chips */}
        <div>
          <div className="flex items-center justify-between mb-1.5 px-0.5">
            <span className="text-[10px] font-semibold tracking-wider text-neutral-500 uppercase">
              Target Muscle
            </span>
            <span className="text-[10px] font-semibold text-brand-forest tabular-nums">
              {totalCount} exercises
            </span>
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {MUSCLE_CHIPS.map((chip) => {
              const active = muscleGroup === chip.value;
              return (
                <button
                  key={chip.value}
                  onClick={() => setMuscleGroup(chip.value)}
                  className={`px-3 py-1.5 text-[11px] font-semibold rounded-xl shrink-0 uppercase tracking-wider transition-all duration-150 ${
                    active
                      ? 'bg-brand-forest text-white shadow-sm'
                      : 'bg-white text-neutral-600 border border-app-border hover:bg-neutral-50'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Advanced Filter Matrix */}
        {showMatrix && (
          <div className="app-card p-3 text-[11px] space-y-2.5 animate-fade-in">
            <div className="flex items-center justify-between text-[10px] font-semibold text-neutral-600">
              <span className="uppercase tracking-wider">Advanced Filters:</span>
              {(categoryFilter || mechanicFilter || forceFilter) && (
                <button
                  onClick={() => {
                    setCategoryFilter('');
                    setMechanicFilter('');
                    setForceFilter('');
                  }}
                  className="text-brand-forest hover:underline"
                >
                  Clear All
                </button>
              )}
            </div>

            {/* Category row */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[9px] font-bold uppercase text-neutral-400 w-10">Cat:</span>
              {CATEGORY_CHIPS.map((c) => {
                const active = categoryFilter === c.value;
                return (
                  <button
                    key={c.value}
                    onClick={() => setCategoryFilter(c.value)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-medium transition-colors ${
                      active
                        ? 'bg-brand-forest text-white'
                        : 'bg-[#F8F9FA] border border-app-border text-neutral-600 hover:bg-neutral-100'
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>

            {/* Mechanic row */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[9px] font-bold uppercase text-neutral-400 w-10">Mech:</span>
              {MECHANIC_CHIPS.map((m) => {
                const active = mechanicFilter === m.value;
                return (
                  <button
                    key={m.value}
                    onClick={() => setMechanicFilter(m.value)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-medium transition-colors ${
                      active
                        ? 'bg-brand-forest text-white'
                        : 'bg-[#F8F9FA] border border-app-border text-neutral-600 hover:bg-neutral-100'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>

            {/* Force row */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[9px] font-bold uppercase text-neutral-400 w-10">Force:</span>
              {FORCE_CHIPS.map((f) => {
                const active = forceFilter === f.value;
                return (
                  <button
                    key={f.value}
                    onClick={() => setForceFilter(f.value)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-medium transition-colors ${
                      active
                        ? 'bg-brand-forest text-white'
                        : 'bg-[#F8F9FA] border border-app-border text-neutral-600 hover:bg-neutral-100'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* ── Exercise Cards List ── */}
      <main className="space-y-3">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 space-y-2.5">
            <div className="w-8 h-8 border-3 border-brand-forest border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs text-neutral-500">Loading exercise library...</p>
          </div>
        ) : exercises.length === 0 ? (
          <div className="app-card p-8 rounded-2xl text-center space-y-2 border-dashed border-2 border-app-border">
            <span className="material-symbols-outlined text-3xl text-neutral-400">search_off</span>
            <h3 className="text-sm font-bold text-neutral-900">No Exercises Found</h3>
            <p className="text-xs text-neutral-500">
              Try adjusting your search query or reset active filters.
            </p>
          </div>
        ) : (
          exercises.map((exercise) => {
            const isSelected = activeCardId === exercise.id;
            const xpBounty = getXpBounty(exercise);
            const rankTier = getExerciseRank(exercise);
            const allocations = getStatAllocations(exercise);

            return (
              <article
                key={exercise.id}
                onClick={() => setActiveCardId(exercise.id)}
                className={`app-card p-3.5 space-y-2.5 transition-all duration-200 cursor-pointer ${
                  isSelected ? 'border-brand-forest/50 shadow-md ring-1 ring-brand-forest/20' : 'hover:border-neutral-300'
                }`}
              >
                {/* Title & XP Bounty */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-semibold text-neutral-400 tabular-nums">
                        #{String(exercise.id).padStart(3, '0')}
                      </span>
                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200/80 tabular-nums">
                        +{xpBounty} XP
                      </span>
                      <span className="text-[10px] font-semibold text-neutral-500 bg-neutral-100 px-1.5 py-0.2 rounded">
                        {rankTier}
                      </span>
                    </div>
                    <h2 className="text-sm font-bold text-neutral-900 mt-1 truncate">
                      {exercise.name}
                    </h2>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setInspectExercise(exercise);
                    }}
                    className="w-7 h-7 flex items-center justify-center text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded-lg transition-colors shrink-0"
                    title="Inspect Exercise Details"
                    aria-label={`Inspect ${exercise.name}`}
                  >
                    <span className="material-symbols-outlined text-[18px]">info</span>
                  </button>
                </div>

                {/* Metadata Pills */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-brand-forest-soft text-brand-forest text-[10px] font-semibold uppercase">
                    {exercise.muscle_group_display || exercise.muscle_group || 'General'}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#F8F9FA] border border-app-border text-neutral-600 text-[10px] font-medium capitalize">
                    {exercise.equipment_display || exercise.equipment || 'Bodyweight'}
                  </span>
                  {exercise.category && (
                    <span className="px-2 py-0.5 rounded-md bg-[#F8F9FA] border border-app-border text-neutral-500 text-[10px] capitalize">
                      {exercise.category}
                    </span>
                  )}
                </div>

                {/* Stat Multipliers & Actions */}
                <div className="flex items-center justify-between pt-2 border-t border-app-border text-xs">
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                    {allocations.map((stat) => (
                      <span
                        key={stat.name}
                        className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#F8F9FA] border border-app-border text-neutral-700 tabular-nums"
                      >
                        {stat.name} +{stat.val.toFixed(1)}x
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 ml-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setInspectExercise(exercise);
                      }}
                      className="text-xs font-semibold text-brand-forest hover:text-brand-forest-dark px-2 py-1 rounded transition-colors"
                    >
                      Details
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate('/workout', { state: { initialExercise: exercise } });
                      }}
                      title="Start Workout with this exercise"
                      className="px-2.5 py-1 rounded-lg bg-brand-forest hover:bg-brand-forest-dark text-white text-xs font-semibold transition-transform active:scale-95 shadow-sm"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </main>

      {/* ── Exercise Detail Inspection Modal ── */}
      {inspectExercise && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-neutral-900/60 backdrop-blur-sm animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInspectExercise(null);
          }}
        >
          <div className="relative w-full max-w-[420px] max-h-[90dvh] flex flex-col bg-white rounded-2xl shadow-2xl border border-app-border overflow-hidden text-neutral-800">
            {/* Modal Header */}
            <div className="px-4 py-3.5 border-b border-app-border bg-[#F8F9FA] flex items-start justify-between">
              <div>
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="text-[10px] font-semibold text-neutral-400 tabular-nums">
                    EX-{String(inspectExercise.id).padStart(3, '0')}
                  </span>
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200/80 tabular-nums">
                    +{getXpBounty(inspectExercise)} XP
                  </span>
                </div>
                <h3 className="text-base font-bold text-neutral-900 tracking-tight">
                  {inspectExercise.name}
                </h3>
              </div>
              <button
                onClick={() => setInspectExercise(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-neutral-700 hover:bg-neutral-200/50 transition-colors"
                aria-label="Close details"
              >
                ✕
              </button>
            </div>

            <div className="overflow-y-auto flex-1 p-4 space-y-3.5 text-xs">
              {/* Tags */}
              <div className="flex flex-wrap gap-1.5">
                <span className="px-2 py-0.5 rounded-md bg-brand-forest-soft text-brand-forest text-[10px] font-semibold uppercase">
                  {inspectExercise.muscle_group_display || inspectExercise.muscle_group || 'Primary'}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#F8F9FA] border border-app-border text-neutral-700 text-[10px] font-medium capitalize">
                  {inspectExercise.equipment_display || inspectExercise.equipment || 'Bodyweight'}
                </span>
                {inspectExercise.mechanic && (
                  <span className="px-2 py-0.5 rounded-md bg-[#F8F9FA] border border-app-border text-neutral-600 text-[10px] capitalize">
                    {inspectExercise.mechanic}
                  </span>
                )}
              </div>

              {/* Target Muscles */}
              {(inspectExercise.primary_muscles?.length > 0 || inspectExercise.secondary_muscles?.length > 0) && (
                <div className="p-3 rounded-xl bg-[#F8F9FA] border border-app-border space-y-1">
                  <span className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider block">
                    Muscle Recruitment
                  </span>
                  {inspectExercise.primary_muscles?.length > 0 && (
                    <div className="text-neutral-700 text-xs">
                      <strong className="text-neutral-900 font-semibold">Primary: </strong>
                      {inspectExercise.primary_muscles.join(', ')}
                    </div>
                  )}
                  {inspectExercise.secondary_muscles?.length > 0 && (
                    <div className="text-neutral-500 text-[11px]">
                      <strong className="text-neutral-700 font-medium">Secondary: </strong>
                      {inspectExercise.secondary_muscles.join(', ')}
                    </div>
                  )}
                </div>
              )}

              {/* 6-Stat Multiplier Grid */}
              <div className="p-3 rounded-xl bg-[#F8F9FA] border border-app-border space-y-2">
                <span className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider block">
                  Attribute Progression Impact
                </span>
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { label: 'STR', val: inspectExercise.stat_str },
                    { label: 'VIT', val: inspectExercise.stat_vit },
                    { label: 'AGI', val: inspectExercise.stat_agi },
                    { label: 'END', val: inspectExercise.stat_end },
                    { label: 'FLX', val: inspectExercise.stat_flx },
                    { label: 'PER', val: inspectExercise.stat_per },
                  ].map((s) => (
                    <div key={s.label} className="p-1.5 rounded-lg bg-white border border-app-border">
                      <div className="text-[9px] font-medium text-neutral-400">{s.label}</div>
                      <div className="text-xs font-bold text-neutral-900 tabular-nums">
                        +{Number(s.val || 0).toFixed(1)}x
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Instructions */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider block">
                  Execution Instructions
                </span>
                {Array.isArray(inspectExercise.instructions) && inspectExercise.instructions.length > 0 ? (
                  <ol className="space-y-1 text-xs text-neutral-600 list-decimal list-inside leading-relaxed">
                    {inspectExercise.instructions.map((step, idx) => (
                      <li key={idx} className="pl-0.5">
                        {step}
                      </li>
                    ))}
                  </ol>
                ) : inspectExercise.description ? (
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    {inspectExercise.description}
                  </p>
                ) : (
                  <p className="text-xs text-neutral-400 italic">
                    Focus on clean execution, controlled tempo, and full range of motion.
                  </p>
                )}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-3.5 border-t border-app-border flex items-center gap-2">
              <button
                onClick={() => setInspectExercise(null)}
                className="flex-1 py-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-xs font-semibold text-neutral-700 transition-colors"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setInspectExercise(null);
                  navigate('/workout', { state: { initialExercise: inspectExercise } });
                }}
                className="flex-1 py-2.5 rounded-xl bg-brand-forest hover:bg-brand-forest-dark text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5 active:scale-95"
              >
                Start Workout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
