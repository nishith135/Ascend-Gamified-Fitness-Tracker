import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSystemNotification } from '../context/SystemNotificationContext';
import api from '../services/api';

export default function ActiveWorkoutPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const { notify, showLevelUp, showRankUp, showAchievement } = useSystemNotification();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [allExercises, setAllExercises] = useState([]);
  const [finishing, setFinishing] = useState(false);
  const [finished, setFinished] = useState(false);

  // ─── AI Quick-Log state ───────────────────────────────────────────────────
  const [showAiLog, setShowAiLog] = useState(false);
  const [aiLogText, setAiLogText] = useState('');
  const [aiLogLoading, setAiLogLoading] = useState(false);
  const [aiLogError, setAiLogError] = useState(null);

  const [workoutExercises, setWorkoutExercises] = useState([]);
  const [restTime, setRestTime] = useState(0);
  const [showRest, setShowRest] = useState(false);
  const restRef = useRef(null);

  const startSession = useCallback(async () => {
    try {
      const sessionId = location.state?.sessionId;
      let sessionData;
      if (sessionId) {
        sessionData = await api.getSession(sessionId);
      } else {
        sessionData = await api.startSession({ name: 'Quick Workout' });
      }
      setSession(sessionData);

      if (sessionData.sets && sessionData.sets.length > 0) {
        const groups = {};
        sessionData.sets.forEach((set) => {
          if (!groups[set.exercise]) {
            groups[set.exercise] = {
              exerciseId: set.exercise,
              exerciseName: set.exercise_name,
              exerciseStat: set.exercise_stat,
              loggedSets: [],
              pendingSets: [],
            };
          }
          groups[set.exercise].loggedSets.push({
            id: set.id,
            set_number: set.set_number,
            reps: set.reps,
            weight_kg: set.weight_kg,
            duration_seconds: set.duration_seconds,
          });
        });
        setWorkoutExercises(Object.values(groups));
      } else if (location.state?.initialExercise) {
        const initEx = location.state.initialExercise;
        setWorkoutExercises([{
          exerciseId: initEx.id,
          exerciseName: initEx.name,
          exerciseStat: initEx.default_stat || 'STR',
          loggedSets: [],
          pendingSets: [{ set_number: 1, reps: '', weight_kg: '', duration_seconds: '' }],
        }]);
      }
    } catch (err) {
      console.error('Failed to start/load session:', err);
    } finally {
      setLoading(false);
    }
  }, [location.state]);

  useEffect(() => {
    startSession();
  }, [startSession]);

  useEffect(() => {
    if (!session || session.finished_at) return;
    const startTime = new Date(session.started_at).getTime();
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [session]);

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleAddExercise = (exercise) => {
    setShowExercisePicker(false);
    setPickerSearch('');
    if (workoutExercises.find((e) => e.exerciseId === exercise.id)) return;
    setWorkoutExercises([
      ...workoutExercises,
      {
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        exerciseStat: exercise.default_stat,
        loggedSets: [],
        pendingSets: [{ reps: '', weight_kg: '' }],
      },
    ]);
  };

  const addPendingRow = (exerciseIndex) => {
    setWorkoutExercises((prev) =>
      prev.map((ex, i) =>
        i === exerciseIndex
          ? { ...ex, pendingSets: [...ex.pendingSets, { reps: '', weight_kg: '' }] }
          : ex
      )
    );
  };

  const updatePendingSet = (exerciseIndex, setIndex, field, value) => {
    setWorkoutExercises((prev) =>
      prev.map((ex, i) =>
        i === exerciseIndex
          ? {
              ...ex,
              pendingSets: ex.pendingSets.map((s, j) =>
                j === setIndex ? { ...s, [field]: value } : s
              ),
            }
          : ex
      )
    );
  };

  const logSet = async (exerciseIndex, setIndex) => {
    const ex = workoutExercises[exerciseIndex];
    const pending = ex.pendingSets[setIndex];
    const reps = parseInt(pending.reps, 10) || 0;
    const weight = parseFloat(pending.weight_kg) || 0;

    if (reps === 0) return;

    const setNumber = ex.loggedSets.length + 1;

    try {
      const result = await api.addSet(session.id, {
        exercise: ex.exerciseId,
        set_number: setNumber,
        reps: reps,
        weight_kg: weight,
      });

      setWorkoutExercises((prev) =>
        prev.map((e, i) =>
          i === exerciseIndex
            ? {
                ...e,
                loggedSets: [
                  ...e.loggedSets,
                  {
                    id: result.id,
                    set_number: setNumber,
                    reps: reps,
                    weight_kg: weight,
                  },
                ],
                pendingSets: e.pendingSets.filter((_, j) => j !== setIndex),
              }
            : e
        )
      );
    } catch (err) {
      console.error('Failed to log set:', err);
    }
  };

  const removeLoggedSet = async (exerciseIndex, setId) => {
    try {
      await api.removeSet(session.id, setId);
      setWorkoutExercises((prev) =>
        prev.map((ex, i) =>
          i === exerciseIndex
            ? { ...ex, loggedSets: ex.loggedSets.filter((s) => s.id !== setId) }
            : ex
        )
      );
    } catch (err) {
      console.error('Failed to remove set:', err);
    }
  };

  const openExercisePicker = async () => {
    setShowExercisePicker(true);
    if (allExercises.length === 0) {
      try {
        const data = await api.getExercises({ page_size: 200 });
        setAllExercises(data.results || data);
      } catch (err) {
        console.error('Failed to load exercises:', err);
      }
    }
  };

  const startRestTimer = (seconds = 90) => {
    setRestTime(seconds);
    setShowRest(true);
    if (restRef.current) clearInterval(restRef.current);
    restRef.current = setInterval(() => {
      setRestTime((prev) => {
        if (prev <= 1) {
          clearInterval(restRef.current);
          setShowRest(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const stopRestTimer = () => {
    if (restRef.current) clearInterval(restRef.current);
    setShowRest(false);
    setRestTime(0);
  };

  // ─── AI Quick-Log handler ─────────────────────────────────────────────────
  const handleAiLog = async () => {
    if (!aiLogText.trim()) return;
    setAiLogLoading(true);
    setAiLogError(null);

    let exercises = allExercises;
    if (exercises.length === 0) {
      try {
        const data = await api.getExercises({ page_size: 200 });
        exercises = data.results || data;
        setAllExercises(exercises);
      } catch {
        // Continue even if library load fails
      }
    }

    try {
      const parsed = await api.parseWorkout(aiLogText);
      const parsedExercises = parsed.exercises || [];

      if (parsedExercises.length === 0) {
        setAiLogError('No exercises could be extracted from your text. Try being more specific.');
        return;
      }

      parsedExercises.forEach((parsedEx) => {
        const nameLower = parsedEx.exercise_name.toLowerCase();
        const matched = exercises.find((ex) =>
          ex.name.toLowerCase().includes(nameLower) ||
          nameLower.includes(ex.name.toLowerCase())
        );

        const exerciseId = matched?.id || null;
        const exerciseName = matched?.name || parsedEx.exercise_name;
        const exerciseStat = matched?.default_stat || 'STR';

        if (exerciseId && workoutExercises.find((e) => e.exerciseId === exerciseId)) return;

        const pendingSets = parsedEx.sets.map((s) => ({
          reps: s.reps != null ? String(s.reps) : '',
          weight_kg: s.weight_kg != null ? String(s.weight_kg) : '',
        }));

        setWorkoutExercises((prev) => [
          ...prev,
          {
            exerciseId,
            exerciseName,
            exerciseStat,
            loggedSets: [],
            pendingSets: pendingSets.length > 0 ? pendingSets : [{ reps: '', weight_kg: '' }],
          },
        ]);
      });

      setShowAiLog(false);
      setAiLogText('');
      notify({ type: 'system', message: `${parsedExercises.length} exercise(s) added via AI parsing` });
    } catch (err) {
      setAiLogError(err.data?.detail || err.message || 'AI parsing failed. Please try again.');
    } finally {
      setAiLogLoading(false);
    }
  };

  const totalLoggedSets = workoutExercises.reduce((acc, ex) => acc + ex.loggedSets.length, 0);

  const handleFinish = async () => {
    if (!session || finishing) return;
    setFinishing(true);

    try {
      // Auto-log pending sets with entered reps
      for (let exIdx = 0; exIdx < workoutExercises.length; exIdx++) {
        const ex = workoutExercises[exIdx];
        for (let setIdx = 0; setIdx < ex.pendingSets.length; setIdx++) {
          const p = ex.pendingSets[setIdx];
          const repsVal = p.reps ? parseInt(p.reps, 10) : (totalLoggedSets === 0 ? 10 : null);
          if (repsVal && repsVal > 0) {
            try {
              await api.addSet(session.id, {
                exercise: ex.exerciseId,
                set_number: ex.loggedSets.length + setIdx + 1,
                reps: repsVal,
                weight_kg: p.weight_kg ? parseFloat(p.weight_kg) : null,
                duration_seconds: p.duration_seconds ? parseInt(p.duration_seconds, 10) : null,
              });
            } catch (err) {
              console.error('Auto-log pending set failed:', err);
            }
          }
        }
      }

      const result = await api.finishSession(session.id);
      setSession(result);
      setFinished(true);

      // Fire gamification events
      notify({ type: 'quest', message: `Workout Complete — +${result.xp_earned} XP earned` });

      if (result.ranked_up) {
        setTimeout(() => showRankUp({ newRank: result.new_rank }), 800);
      } else if (result.leveled_up) {
        setTimeout(() => showLevelUp({ newLevel: result.new_level, xpEarned: result.xp_earned }), 600);
      }

      if (result.new_achievements && result.new_achievements.length > 0) {
        result.new_achievements.forEach((ua, i) => {
          setTimeout(() => {
            showAchievement(ua);
            notify({ type: 'achievement', message: `Achievement Unlocked: ${ua.achievement.title}` });
          }, (result.ranked_up || result.leveled_up ? 3500 : 500) + i * 5500);
        });
      }

      refreshProfile();
    } catch (err) {
      console.error('Failed to finish session:', err);
    } finally {
      setFinishing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-[#1B4D3E] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="app-card p-6 text-center">
        <span className="material-symbols-outlined text-[#FA5252] text-4xl mb-4">warning</span>
        <div className="text-sm text-neutral-600 mb-6">Failed to initialize workout session.</div>
        <button
          className="px-5 py-2.5 bg-[#1B4D3E] text-white rounded-lg text-xs font-semibold tracking-wider hover:bg-[#153e32] transition-colors"
          onClick={() => navigate('/')}
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="text-center pt-8 pb-12 animate-in">
        <div className="w-16 h-16 mx-auto mb-4 bg-[#1B4D3E]/10 rounded-2xl flex items-center justify-center text-3xl">
          🏆
        </div>
        <div className="inline-block px-3 py-1 rounded-full bg-[#1B4D3E]/10 text-[#1B4D3E] text-[11px] font-bold uppercase tracking-wider mb-2">
          Session Finished
        </div>
        <h2 className="text-2xl font-bold text-neutral-900 tracking-tight mb-1">
          Workout Complete
        </h2>
        <p className="text-xs text-neutral-500 font-medium mb-6">
          {session.name} • {session.duration_minutes || Math.max(1, Math.round(elapsed / 60))} min
        </p>
        
        <div className="app-card max-w-sm mx-auto p-5 text-left mb-6">
          <div className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider mb-3 pb-2 border-b border-[#E9ECEF]">
            Performance Summary
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#F8F9FA] p-3 rounded-lg border border-[#E9ECEF]">
              <div className="text-[10px] text-neutral-500 uppercase tracking-wider font-semibold">Experience Gained</div>
              <div className="font-mono text-2xl font-bold text-[#1B4D3E] mt-0.5">
                +{session.xp_earned} <span className="text-xs font-sans font-medium text-neutral-400">XP</span>
              </div>
            </div>
            <div className="bg-[#F8F9FA] p-3 rounded-lg border border-[#E9ECEF]">
              <div className="text-[10px] text-neutral-500 uppercase tracking-wider font-semibold">Sets Logged</div>
              <div className="font-mono text-2xl font-bold text-neutral-900 mt-0.5">
                {session.sets?.length || totalLoggedSets}
              </div>
            </div>
          </div>
        </div>

        <button 
          className="px-8 py-3 bg-[#1B4D3E] hover:bg-[#153e32] text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm transition-colors"
          onClick={() => navigate('/')}
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  // Filter exercises for modal search
  const filteredPickerExercises = allExercises.filter((ex) => {
    if (!pickerSearch.trim()) return true;
    const term = pickerSearch.toLowerCase();
    return (
      ex.name.toLowerCase().includes(term) ||
      (ex.muscle_group_display && ex.muscle_group_display.toLowerCase().includes(term))
    );
  });

  return (
    <div className="space-y-4">
      {/* Sticky Header */}
      <div className="flex justify-between items-center app-card p-3.5 sticky top-3 z-30 shadow-sm">
        <div>
          <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Workout in progress</div>
          <h1 className="text-sm font-bold text-neutral-900 truncate max-w-[140px]">
            {session.name}
          </h1>
          <div className="font-mono text-lg font-bold text-[#1B4D3E] tracking-tight">
            {formatTime(elapsed)}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            className="w-9 h-9 flex items-center justify-center rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 transition-colors"
            onClick={openExercisePicker}
            aria-label="Add Exercise"
            title="Add Exercise"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
          </button>
          <button
            className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#1B4D3E]/10 hover:bg-[#1B4D3E]/20 text-[#1B4D3E] transition-colors"
            onClick={() => { setShowAiLog(true); setAiLogError(null); }}
            aria-label="Log workout via AI"
            title="Log workout via AI"
          >
            <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
          </button>
          <button
            className="px-3.5 py-2 bg-[#1B4D3E] hover:bg-[#153e32] text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
            onClick={handleFinish}
            disabled={finishing}
          >
            {finishing ? 'Finishing...' : 'Complete'}
          </button>
        </div>
      </div>

      {/* Exercise Groups */}
      {workoutExercises.map((ex, exIdx) => (
        <div key={ex.exerciseId || exIdx} className="app-card p-4">
          {/* Exercise Header */}
          <div className="flex justify-between items-center mb-3 pb-2.5 border-b border-[#E9ECEF]">
            <span className="text-sm font-bold text-neutral-900">{ex.exerciseName}</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#1B4D3E]/10 text-[#1B4D3E]">
              {ex.exerciseStat || 'STR'}
            </span>
          </div>

          {/* Table Header */}
          <div className="grid grid-cols-[36px_1fr_1fr_44px] gap-2 mb-2 px-1 text-[10px] font-bold text-neutral-400 uppercase tracking-wider text-center">
            <span className="text-left">Set</span>
            <span>Reps</span>
            <span>Kg</span>
            <span></span>
          </div>

          {/* Logged Sets */}
          {ex.loggedSets.map((set) => (
            <div key={set.id} className="grid grid-cols-[36px_1fr_1fr_44px] gap-2 mb-2 items-center text-center bg-[#F8F9FA] py-2 px-2 rounded-lg border border-[#E9ECEF]">
              <span className="font-mono text-xs font-bold text-[#1B4D3E] text-left flex items-center gap-0.5">
                <span className="material-symbols-outlined text-[14px]">check</span>{set.set_number}
              </span>
              <span className="font-mono text-xs font-bold text-neutral-800">{set.reps}</span>
              <span className="font-mono text-xs font-bold text-neutral-800">{set.weight_kg != null && set.weight_kg !== '' ? set.weight_kg : '—'}</span>
              <button 
                className="w-7 h-7 mx-auto flex items-center justify-center text-neutral-400 hover:text-[#FA5252] transition-colors rounded"
                onClick={() => removeLoggedSet(exIdx, set.id)}
                aria-label="Remove set"
              >
                <span className="material-symbols-outlined text-[16px]">delete</span>
              </button>
            </div>
          ))}

          {/* Pending Sets */}
          {ex.pendingSets.map((pending, setIdx) => (
            <div key={`pending-${setIdx}`} className="grid grid-cols-[36px_1fr_1fr_44px] gap-2 mb-2 items-center text-center px-1">
              <span className="font-mono text-xs font-bold text-neutral-400 text-left">
                {ex.loggedSets.length + setIdx + 1}
              </span>
              <input
                className="w-full bg-white border border-[#CED4DA] focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E] rounded-lg py-1.5 px-2 text-center font-mono text-sm font-semibold text-neutral-900 outline-none transition-colors"
                type="number"
                placeholder="0"
                value={pending.reps}
                onChange={(e) => updatePendingSet(exIdx, setIdx, 'reps', e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && logSet(exIdx, setIdx)}
              />
              <input
                className="w-full bg-white border border-[#CED4DA] focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E] rounded-lg py-1.5 px-2 text-center font-mono text-sm font-semibold text-neutral-900 outline-none transition-colors"
                type="number"
                placeholder="0"
                value={pending.weight_kg}
                onChange={(e) => updatePendingSet(exIdx, setIdx, 'weight_kg', e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && logSet(exIdx, setIdx)}
              />
              <button 
                className="w-8 h-8 mx-auto flex items-center justify-center rounded-lg bg-[#1B4D3E] text-white hover:bg-[#153e32] transition-colors disabled:opacity-30 disabled:hover:bg-[#1B4D3E]"
                onClick={() => logSet(exIdx, setIdx)}
                disabled={!pending.reps}
                aria-label="Confirm set"
              >
                <span className="material-symbols-outlined text-[16px]">check</span>
              </button>
            </div>
          ))}

          {/* Action Buttons */}
          <div className="flex gap-2 mt-3 pt-2.5 border-t border-[#E9ECEF]">
            <button 
              className="flex-1 py-2 px-3 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold tracking-wide transition-colors flex items-center justify-center gap-1"
              onClick={() => addPendingRow(exIdx)}
            >
              <span className="material-symbols-outlined text-[16px]">add</span> Add Set
            </button>
            <button 
              className="flex-1 py-2 px-3 rounded-lg border border-[#1B4D3E]/30 text-[#1B4D3E] hover:bg-[#1B4D3E]/5 text-xs font-semibold tracking-wide transition-colors flex items-center justify-center gap-1"
              onClick={() => startRestTimer(90)}
            >
              <span className="material-symbols-outlined text-[16px]">timer</span> Rest 90s
            </button>
          </div>
        </div>
      ))}

      {/* Empty State */}
      {workoutExercises.length === 0 && (
        <div className="app-card p-8 text-center border-dashed border-2 border-[#CED4DA]">
          <span className="material-symbols-outlined text-3xl text-neutral-400 mb-2">fitness_center</span>
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1">No Exercises Added</div>
          <p className="text-xs text-neutral-400 mb-4">Add your first exercise to start recording sets.</p>
          <button
            onClick={openExercisePicker}
            className="px-4 py-2 bg-[#1B4D3E] text-white rounded-lg text-xs font-semibold hover:bg-[#153e32] transition-colors inline-flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            Select Exercise
          </button>
        </div>
      )}

      {/* Rest Timer Overlay */}
      {showRest && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center cursor-pointer p-6"
          onClick={stopRestTimer}
        >
          <div className="app-card w-full max-w-xs p-6 text-center shadow-xl animate-in" onClick={(e) => e.stopPropagation()}>
            <div className="w-10 h-10 mx-auto mb-3 rounded-full bg-[#1B4D3E]/10 flex items-center justify-center text-[#1B4D3E]">
              <span className="material-symbols-outlined text-xl">timer</span>
            </div>
            <div className="text-[11px] font-bold text-neutral-400 tracking-widest uppercase mb-1">Rest Timer</div>
            <div className="font-mono text-5xl font-bold text-[#1B4D3E] mb-4">
              {formatTime(restTime)}
            </div>
            <button
              onClick={stopRestTimer}
              className="w-full py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg text-xs font-semibold transition-colors"
            >
              Skip Rest
            </button>
          </div>
        </div>
      )}

      {/* Exercise Picker Modal */}
      {showExercisePicker && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => { setShowExercisePicker(false); setPickerSearch(''); }}
        >
          <div
            className="bg-white w-full max-w-md h-[80vh] flex flex-col rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl animate-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-[#E9ECEF] flex justify-between items-center">
              <h3 className="text-sm font-bold text-neutral-900">Select Exercise</h3>
              <button
                className="w-8 h-8 flex items-center justify-center text-neutral-400 hover:text-neutral-700"
                onClick={() => { setShowExercisePicker(false); setPickerSearch(''); }}
                aria-label="Close"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="p-3 border-b border-[#E9ECEF] bg-[#F8F9FA]">
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-2.5 text-neutral-400 text-[18px]">search</span>
                <input
                  type="text"
                  placeholder="Search exercises..."
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-white border border-[#CED4DA] focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E] rounded-lg text-xs outline-none"
                  autoFocus
                />
              </div>
            </div>
            
            <div className="overflow-y-auto flex-1 p-2 divide-y divide-[#E9ECEF]">
              {filteredPickerExercises.map((ex) => {
                const alreadyAdded = workoutExercises.find((w) => w.exerciseId === ex.id);
                return (
                  <div
                    key={ex.id}
                    onClick={() => !alreadyAdded && handleAddExercise(ex)}
                    className={`p-3 rounded-lg flex justify-between items-center transition-colors ${
                      alreadyAdded
                        ? 'opacity-40 cursor-not-allowed bg-neutral-50'
                        : 'hover:bg-neutral-50 cursor-pointer'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-neutral-900">
                        {ex.name} {alreadyAdded && <span className="text-[10px] font-normal text-neutral-400">(Added)</span>}
                      </div>
                      <div className="flex gap-2 mt-1">
                        <span className="text-[10px] text-neutral-500 font-medium">{ex.muscle_group_display}</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600">
                      {ex.default_stat || 'STR'}
                    </span>
                  </div>
                );
              })}
              {filteredPickerExercises.length === 0 && (
                <div className="text-center py-8 text-xs text-neutral-400">
                  No exercises matching &ldquo;{pickerSearch}&rdquo;
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* AI Quick-Log Modal */}
      {showAiLog && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowAiLog(false)}
        >
          <div
            className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl animate-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 pt-5 pb-3 border-b border-[#E9ECEF] flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#1B4D3E] text-xl">auto_awesome</span>
                <h3 className="text-sm font-bold text-neutral-900">AI Workout Quick-Log</h3>
              </div>
              <button
                className="w-8 h-8 flex items-center justify-center text-neutral-400 hover:text-neutral-700"
                onClick={() => setShowAiLog(false)}
                aria-label="Close"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Content */}
            <div className="px-5 py-4">
              <p className="text-xs text-neutral-600 mb-3 leading-relaxed">
                Describe your workout in natural language. ASCEND will parse it into exercises, sets, and weights.
              </p>

              <textarea
                id="ai-log-input"
                value={aiLogText}
                onChange={(e) => setAiLogText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && e.ctrlKey) handleAiLog();
                }}
                placeholder={'e.g. "3 sets bench press 80kg 10 reps, then 4 sets of squats 100kg 8 reps"'}
                rows={4}
                disabled={aiLogLoading}
                className="w-full bg-[#F8F9FA] border border-[#CED4DA] focus:border-[#1B4D3E] focus:ring-1 focus:ring-[#1B4D3E] rounded-xl p-3 text-xs text-neutral-900 outline-none resize-none disabled:opacity-50"
                autoFocus
              />

              {/* Quick Preset Chips */}
              <div className="flex gap-1.5 flex-wrap mt-2.5">
                {[
                  '3 sets bench press 80kg 10 reps',
                  '4 sets squats 100kg 8 reps and 3 sets pullups',
                  '3 sets overhead press 40kg 10 reps',
                ].map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAiLogText(preset)}
                    className="text-[10px] px-2.5 py-1 rounded-full bg-[#1B4D3E]/10 hover:bg-[#1B4D3E]/20 text-[#1B4D3E] font-medium transition-colors truncate max-w-full"
                  >
                    + {preset}
                  </button>
                ))}
              </div>

              {aiLogError && (
                <div className="mt-3 text-xs text-[#FA5252] bg-red-50 border border-red-200 rounded-lg p-2.5">
                  ⚠ {aiLogError}
                </div>
              )}

              <button
                id="ai-log-submit"
                onClick={handleAiLog}
                disabled={!aiLogText.trim() || aiLogLoading}
                className="mt-4 w-full py-2.5 bg-[#1B4D3E] hover:bg-[#153e32] text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-40 flex items-center justify-center gap-2"
              >
                {aiLogLoading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Parsing Workout...
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
                    Parse Workout
                  </>
                )}
              </button>
              <p className="text-[10px] text-neutral-400 text-center mt-2">
                Press Ctrl+Enter to submit
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
