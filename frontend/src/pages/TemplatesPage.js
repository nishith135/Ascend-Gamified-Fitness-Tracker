import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function TemplatesPage() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [exercises, setExercises] = useState([]);

  const [newName, setNewName] = useState('');
  const [selectedExercises, setSelectedExercises] = useState([]);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      const data = await api.getTemplates();
      setTemplates(data.results || data);
    } catch (err) {
      console.error('Failed to load templates:', err);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = async () => {
    setShowCreate(true);
    try {
      const data = await api.getExercises({ page_size: 200 });
      setExercises(data.results || data);
    } catch (err) {
      console.error('Failed to load exercises:', err);
    }
  };

  const addExercise = (exercise) => {
    if (selectedExercises.find((e) => e.exercise === exercise.id)) return;
    setSelectedExercises([
      ...selectedExercises,
      { exercise: exercise.id, name: exercise.name, target_sets: 3, target_reps: 10, order: selectedExercises.length },
    ]);
  };

  const removeExercise = (index) => {
    setSelectedExercises(selectedExercises.filter((_, i) => i !== index));
  };

  const updateExercise = (index, field, value) => {
    setSelectedExercises(
      selectedExercises.map((ex, i) =>
        i === index ? { ...ex, [field]: parseInt(value) || 0 } : ex
      )
    );
  };

  const handleCreate = async () => {
    if (!newName.trim() || selectedExercises.length === 0) return;
    setCreating(true);
    try {
      await api.createTemplate({
        name: newName.trim(),
        template_exercises: selectedExercises.map((ex, idx) => ({
          exercise: ex.exercise,
          target_sets: ex.target_sets,
          target_reps: ex.target_reps,
          order: idx,
        })),
      });
      setShowCreate(false);
      setNewName('');
      setSelectedExercises([]);
      fetchTemplates();
    } catch (err) {
      console.error('Failed to create template:', err);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this workout routine?')) return;
    try {
      await api.deleteTemplate(id);
      setTemplates(templates.filter((t) => t.id !== id));
    } catch (err) {
      console.error('Failed to delete template:', err);
    }
  };

  const startFromTemplate = async (template) => {
    try {
      const session = await api.startSession({
        name: template.name,
        template: template.id,
      });
      navigate('/workout', { state: { sessionId: session.id } });
    } catch (err) {
      console.error('Failed to start session:', err);
    }
  };

  return (
    <div className="space-y-4 pb-6 text-neutral-800">
      {/* ── Top Header Card ── */}
      <section className="app-card p-3.5 flex justify-between items-center">
        <div>
          <span className="text-[10px] font-semibold tracking-wider text-neutral-500 uppercase block">
            Saved Routines
          </span>
          <h1 className="text-base font-bold text-neutral-900 tracking-tight">
            Workout Routines
          </h1>
        </div>
        <button
          className="px-3.5 py-2 bg-brand-forest hover:bg-brand-forest-dark text-white rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 shadow-sm active:scale-95"
          onClick={openCreateModal}
        >
          <span className="material-symbols-outlined text-[16px]">add</span>
          Create
        </button>
      </section>

      {/* ── Content ── */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-3 border-brand-forest border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : templates.length === 0 ? (
        <div className="app-card p-8 rounded-2xl text-center border-dashed border-2 border-app-border space-y-2">
          <span className="material-symbols-outlined text-3xl text-neutral-400">description</span>
          <p className="text-xs font-semibold text-neutral-700">No workout routines created yet</p>
          <p className="text-[11px] text-neutral-500">
            Create reusable templates to quickly launch your training sessions.
          </p>
          <button
            onClick={openCreateModal}
            className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 bg-brand-forest-soft hover:bg-brand-forest/15 text-brand-forest rounded-lg text-xs font-semibold transition-colors"
          >
            + Create First Routine
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {templates.map((template) => (
            <div
              key={template.id}
              className="app-card p-3.5 flex justify-between items-center hover:border-brand-forest/30 transition-colors"
            >
              <div className="min-w-0 pr-3">
                <div className="font-bold text-neutral-900 text-sm truncate">
                  {template.name}
                </div>
                <div className="text-[11px] text-neutral-500 mt-0.5 font-medium tabular-nums">
                  {template.exercise_count || template.template_exercises?.length || 0} exercises
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  className="w-9 h-9 rounded-xl bg-brand-forest-soft hover:bg-brand-forest/15 text-brand-forest flex items-center justify-center transition-colors active:scale-95"
                  onClick={() => startFromTemplate(template)}
                  title="Start Workout"
                  aria-label={`Start workout for ${template.name}`}
                >
                  <span className="material-symbols-outlined text-[18px]">play_arrow</span>
                </button>
                <button
                  className="w-9 h-9 rounded-xl text-neutral-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors active:scale-95"
                  onClick={() => handleDelete(template.id)}
                  title="Delete Routine"
                  aria-label={`Delete ${template.name}`}
                >
                  <span className="material-symbols-outlined text-[18px]">delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Create Routine Modal ── */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 bg-neutral-900/60 backdrop-blur-sm flex items-center justify-center p-3 animate-fade-in"
          onClick={() => setShowCreate(false)}
        >
          <div
            className="relative w-full max-w-[420px] max-h-[90dvh] flex flex-col bg-white rounded-2xl shadow-2xl border border-app-border overflow-hidden text-neutral-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3.5 border-b border-app-border bg-[#F8F9FA] flex justify-between items-center">
              <div>
                <span className="text-[10px] font-semibold tracking-wider text-neutral-500 uppercase block">
                  New Template
                </span>
                <h3 className="text-base font-bold text-neutral-900 tracking-tight">
                  Create Workout Routine
                </h3>
              </div>
              <button
                onClick={() => setShowCreate(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-neutral-700 hover:bg-neutral-200/50 transition-colors"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <div className="overflow-y-auto flex-1 p-4 space-y-3.5 text-xs">
              <div>
                <label className="block text-[10px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">
                  Routine Name *
                </label>
                <input
                  className="w-full px-3 py-2 bg-[#F8F9FA] border border-app-border rounded-xl text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-brand-forest focus:ring-1 focus:ring-brand-forest text-xs"
                  placeholder="e.g. Upper Body Strength"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  autoFocus
                />
              </div>

              {selectedExercises.length > 0 && (
                <div>
                  <label className="block text-[10px] font-semibold text-neutral-600 uppercase tracking-wider mb-1.5">
                    Selected Exercises ({selectedExercises.length})
                  </label>
                  <div className="space-y-1.5">
                    {selectedExercises.map((ex, idx) => (
                      <div
                        key={idx}
                        className="bg-[#F8F9FA] p-2.5 rounded-xl border border-app-border flex items-center gap-2"
                      >
                        <span className="font-semibold text-xs text-neutral-900 flex-1 truncate">
                          {ex.name}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <input
                            className="w-12 px-1 py-0.5 bg-white border border-app-border rounded text-center text-xs tabular-nums focus:outline-none focus:border-brand-forest"
                            type="number"
                            min="1"
                            value={ex.target_sets}
                            onChange={(e) => updateExercise(idx, 'target_sets', e.target.value)}
                            title="Target Sets"
                          />
                          <span className="text-[10px] text-neutral-400 font-medium">sets ×</span>
                          <input
                            className="w-12 px-1 py-0.5 bg-white border border-app-border rounded text-center text-xs tabular-nums focus:outline-none focus:border-brand-forest"
                            type="number"
                            min="1"
                            value={ex.target_reps}
                            onChange={(e) => updateExercise(idx, 'target_reps', e.target.value)}
                            title="Target Reps"
                          />
                          <span className="text-[10px] text-neutral-400 font-medium">reps</span>
                        </div>
                        <button
                          className="w-6 h-6 flex items-center justify-center text-neutral-400 hover:text-rose-600 transition-colors"
                          onClick={() => removeExercise(idx)}
                          aria-label={`Remove ${ex.name}`}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-semibold text-neutral-600 uppercase tracking-wider mb-1.5">
                  Add Exercises
                </label>
                <div className="max-h-44 overflow-y-auto border border-app-border rounded-xl bg-[#F8F9FA] divide-y divide-app-border">
                  {exercises.map((ex) => {
                    const isSelected = selectedExercises.find((s) => s.exercise === ex.id);
                    return (
                      <div
                        key={ex.id}
                        onClick={() => !isSelected && addExercise(ex)}
                        className={`p-2.5 text-xs transition-colors flex items-center justify-between ${
                          isSelected
                            ? 'text-neutral-400 bg-neutral-100/50 cursor-default'
                            : 'text-neutral-900 cursor-pointer hover:bg-white'
                        }`}
                      >
                        <span className="truncate pr-2 font-medium">{ex.name}</span>
                        {isSelected ? (
                          <span className="text-[10px] text-neutral-400 font-medium">Added</span>
                        ) : (
                          <span className="text-xs text-brand-forest font-semibold">+ Add</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-3.5 border-t border-app-border flex gap-2">
              <button
                className="flex-1 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-semibold rounded-xl text-xs transition-colors"
                onClick={() => setShowCreate(false)}
              >
                Cancel
              </button>
              <button
                className="flex-1 py-2.5 bg-brand-forest hover:bg-brand-forest-dark disabled:bg-neutral-200 disabled:text-neutral-400 text-white font-bold rounded-xl text-xs shadow-sm transition-all"
                onClick={handleCreate}
                disabled={creating || !newName.trim() || selectedExercises.length === 0}
              >
                {creating ? 'Creating...' : 'Save Routine'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
