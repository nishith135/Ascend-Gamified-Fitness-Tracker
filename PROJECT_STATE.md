# ASCEND — Current Project State & Engineering Handoff

**Last Updated:** November 2, 2026  
**Document Status:** Live Reference (Must be maintained after meaningful implementation increments)

---

## 1. Document Maintenance Rules

To prevent stale documentation and unfounded claims:
1. **Update Frequency:** Update this document immediately following the completion of any meaningful implementation increment, bug fix, or milestone.
2. **Record Checkpoints:** Record the verification date or checkpoint whenever status entries are updated.
3. **Evidence-Based Status:** Never claim a task is complete solely because an earlier document or prompt claimed completion. Verify against the live codebase.
4. **Separation of Concerns:** Keep pending/proposed architectural decisions strictly separated from ratified and approved architecture.

### Status Conventions
- **`[Verified]`**: Confirmed against the current repository during the latest inspection.
- **`[Previously Verified]`**: Confirmed at an earlier checkpoint but not revalidated in the current inspection session.
- **`[In Progress]`**: Actively being implemented or currently uncommitted in the working tree.
- **`[Pending Verification]`**: Implemented or reported complete, but awaiting independent verification.
- **`[Proposed]`**: Suggested or planned, but not yet approved or implemented.
- **`[Blocked]`**: Cannot proceed due to an unresolved dependency, question, or approval decision.

---

## 2. Project Overview & Current State

ASCEND is in an active development and modernization cycle. The backend core is functional across all major fitness domains (workout tracking, exercises, nutrition, social, AI coaching, and gamification).

The core nutrition tracking engine has recently been implemented (`specs/001-nutrition-logging-core/`). The current overall phase is preparing for the **frontend visual modernization** to transition the presentation from a dark anime aesthetic into a clean, premium, light-themed fitness application.

---

## 3. Technology Stack & Environment

- **Backend:** Python 3.12, Django 5.1.4, Django REST Framework 3.15.2
- **Database:** PostgreSQL 16+ with `pg_trgm` extension enabled
- **Authentication:** JWT via `djangorestframework-simplejwt`
- **Background Tasks:** Celery 5.4.0 + Redis
- **Frontend:** React 19.2.8, React Router v6.30.6, Tailwind CSS 3.4.19, Recharts 3.10.1, React Calendar Heatmap 1.10.0
- **Development Environment:** Windows, PowerShell, Python virtual environment at `backend\venv`
- **Version Control:** Git repository (Bitbucket is the primary repository and authoritative source of truth) on branch `main`

---

## 4. Completed Work & Historical Status

### 4.1 Specification & Governance Framework
- `[Verified]` Ratified `.specify/memory/constitution.md` (10 core engineering principles intact).
- `[Verified]` Repository governance established (`AGENTS.md`, `ENGINEERING_RULES.md`, `DESIGN_SYSTEM.md`, `SYSTEM_ARCHITECTURE.md`, `API_CONTRACTS.md`, `ARCHITECTURE_DECISIONS.md`).
- `[Verified]` Local agent skills established (`ascend-audit`, `ascend-plan`, `ascend-implement`, `ascend-review`, `ascend-document`, `baseline-ui`).

### 4.2 Nutrition Core Implementation (`specs/001-nutrition-logging-core/`)
- `[Previously Verified]` Implemented data models: `FoodItem`, `FoodPortion`, `FoodLogEntry`, `NutritionLog`, `Nutrient`, `NutrientTarget`, `FoodSearchMiss`.
- `[Previously Verified]` Migrations created and applied: `0006_enable_trigram_extension.py` and `0007_fooditem_trigram_index.py`.
- `[Previously Verified]` Seeded reference data: 7,793 USDA foods (`load_foods.py`), 14,431 portion records (`load_portions.py`), and 19 ICMR-NIN RDA 2020 targets (`seed_nutrient_targets.py`).
- `[Previously Verified]` Implemented `nutrition/services.py` for authoritative daily totals, macro calculations, and Core 10 micronutrient tracking.
- `[Previously Verified]` Implemented frontend nutrition components: `DailyTotalsCard`, `Core10Card`, `MealSection`, `FoodEntryRow`, `FoodSearchModal`, `CustomFoodModal`, `WaterReservoirCard`.
- `[Previously Verified: 2026-11-01]` Automated test suite: 20 unit tests passing (`backend\manage.py test nutrition`).

### 4.3 Core Workout, Social & Gamification Backend
- `[Previously Verified]` Implemented `WorkoutTemplate`, `WorkoutSession`, `SetLog`, and `Exercise` models.
- `[Previously Verified]` Implemented athlete RPG stat distribution across the 6 core attributes (STR, VIT, AGI, END, FLX, PER).
- `[Previously Verified]` Implemented Celery tasks for daily quest reset and streak evaluations (`gamification/tasks.py`).
- `[Previously Verified]` Implemented AI Coach tool calling (`ai/tools.py`) and multi-provider client (`ai/client.py`).
- `[Previously Verified]` Implemented `Friendship` model and rolling 7-day leaderboard calculations (`social/views.py`).

---

## 5. Work in Progress (Uncommitted Working Tree State)

`[In Progress]` The following files represent working tree modifications from the Phase 4 Nutrition feature that are currently unstaged and protected:
- `backend/ascend/settings.py` (CORS and installed apps updates)
- `backend/nutrition/models.py` (Core nutrition models)
- `backend/nutrition/serializers.py` (Nutrition serializers)
- `backend/nutrition/urls.py` (Nutrition routing)
- `backend/nutrition/views.py` (Nutrition view endpoints)
- `frontend/src/pages/NutritionPage.js` (Updated nutrition page container)
- `frontend/src/services/api.js` (Nutrition client methods)
- Untracked management commands, migrations, tests, and component files under `backend/nutrition/` and `frontend/src/components/nutrition/`

---

## 6. Known Issues & Technical Debt

1. `[Verified]` **ESLint Build Warnings (`frontend/src/pages/ExerciseLibraryPage.js`):**
   - Unused variable `useMemo` on line 1.
   - Missing hook dependency `activeCardId` in `useEffect` on line 90.
2. `[Verified]` **Business Logic in Serializer:**
   - `WorkoutSessionFinishSerializer.update` handles XP math, streak updates, and achievement evaluation. Needs decoupling into `workouts/services.py` (logged in ADR-004).
3. `[Verified]` **In-Memory Leaderboard Aggregation:**
   - `social/views.py:LeaderboardView` loops across all users in memory rather than using database-level `annotate(Sum('sessions__xp_earned'))`. Needs optimization when scaling.
4. `[Verified]` **Dark HUD Styling Coupling:**
   - Frontend components still reference `obsidian-void`, `monarch-crimson`, and `ShaderBackground.js` which must be replaced during the light-theme transition.

---

## 7. Pending Architectural & Design Decisions

- `[Proposed]` **ADR-003 (Visual Modernization Tokens):** Approval of final warm off-white surface hex values and forest green primary brand token.
- `[Proposed]` **ADR-004 (Workout Service Layer Extraction):** Approval to extract finish session logic from `WorkoutSessionFinishSerializer` into `workouts/services.py`.
- `[Blocked]` **UI/UX Skill Ingestion:** Awaiting project owner to provide the custom UI/UX design skill to govern component-level visual implementation.

---

## 8. Current Priorities & Next Steps

1. **Priority 1 (Current Task):** Refine repository-local engineering workflow and governance files (`AGENTS.md`, `PROJECT_STATE.md`, `ENGINEERING_RULES.md`, `DESIGN_SYSTEM.md`, `ascend-implement/SKILL.md`).
2. **Priority 2:** Review and ingest the custom UI/UX design skill once provided by the project owner.
3. **Priority 3:** Produce an implementation plan for modernizing `tailwind.config.js`, `index.css`, and shared layout components (`TopAppBar`, `BottomNavBar`, removal of `ShaderBackground.js`) into the light-theme design system.
4. **Priority 4:** Progressively modernize frontend pages (`DashboardPage`, `NutritionPage`, `ActiveWorkoutPage`, etc.).
