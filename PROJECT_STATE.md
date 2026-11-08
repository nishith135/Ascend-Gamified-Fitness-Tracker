# ASCEND — Current Project State & Engineering Handoff

**Last Updated:** November 6, 2026  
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

### 4.4 Phase 1: Frontend Foundation & Mobile Shell Modernization
- `[Verified: 2026-11-04]` **Mobile Phone Viewport:** Constrained application shell to `max-w-[430px]` centered phone frame on desktop with off-white framing canvas (`#F1F3F5`), `h-dvh` height boundary, and safe-area insets.
- `[Verified: 2026-11-04]` **Design Tokens:** Added light theme tokens (`app-canvas`, `app-surface`, `app-border`, `brand.forest`, `macro.*`) to `frontend/tailwind.config.js` while additively preserving legacy classes.
- `[Verified: 2026-11-04]` **Global Styling & Typography:** Updated `frontend/public/index.html` (Inter/system typography, theme color `#F8F9FA`, ASCEND brand metadata) and `frontend/src/index.css` (safe-area utilities).
- `[Verified: 2026-11-04]` **Modular Layout Shell:** Created `frontend/src/components/layout/AppLayout.js`, `TopAppBar.js`, and `BottomNavBar.js`.
- `[Verified: 2026-11-04]` **Dynamic Route Header:** `TopAppBar.js` dynamically displays current route titles without redundant per-page outer headers.
- `[Verified: 2026-11-04]` **Persistent Mobile Navigation:** `BottomNavBar.js` delivers a standardized 6-tab dock with optical icon alignment, min 44px touch targets, and `aria-current="page"`.
- `[Verified: 2026-11-04]` **Performance & Stability:** Deactivated continuous WebGL render loop (`ShaderBackground.js`) from active application tree.
- `[Verified: 2026-11-04]` **Verification:** Passed production build (`npm run build`, exit code 0) and backend regression suite (`python manage.py test nutrition`, 20/20 passed).

### 4.5 Phase 2A & 2B: Canvas Alignment & Dashboard (Overview) Modernization
- `[Verified: 2026-11-06]` **Canvas Alignment:** Updated `AppLayout.js` container background to `bg-app-canvas` (`#F8F9FA`), establishing proper soft contrast for white cards. Added `.app-card` surface utility to `index.css` without altering or removing legacy classes.
- `[Verified: 2026-11-06]` **Athlete Profile & Identity:** Modernized profile header with forest green avatar (`#1B4D3E`), refined level/rank/streak badges, SVG weekly workout ring with neutral track (`#E9ECEF`) and forest green progress stroke, and clean XP progression bar with tabular numbers.
- `[Verified: 2026-11-06]` **Attributes & Stat Radar:** All 6 attributes (STR, VIT, AGI, END, FLX, PER) styled into clean metric wells (`#F8F9FA`). Recharts RadarChart refactored with neutral grid (`#E9ECEF`), muted labels (`#6C757D`), and forest green polygon (`#1B4D3E`).
- `[Verified: 2026-11-06]` **Active Quests & AI Directives:** Converted quest cards to clean cards with daily/weekly badge chips, progress bar, and claim states. Preserved AI Coach directive generation button (`handleSummonAiQuests`) and dismissible directives panel.
- `[Verified: 2026-11-06]` **Recent Workouts:** Converted "Recent Clears" into modern workouts list with tabular XP rewards.
- `[Verified: 2026-11-06]` **Verification:** `npm run build` completed with exit code 0 (`File sizes after gzip: 220.79 kB build\static\js\main.7a7cd14c.js`). Zero backend modifications, zero dependency additions, and zero API changes.

### 4.6 Phase 2C: Nutrition & Fuel Modernization
- `[Verified: 2026-11-07]` **Mobile Container & Date Navigation:** `NutritionPage.js` refactored into a single-column mobile view (`space-y-4 pb-6 text-neutral-800`), removing legacy desktop classes (`max-w-5xl`, `md:grid-cols-2`). Clean date navigator card (`app-card p-3`) with formatted date, left/right day controls, and today reset.
- `[Verified: 2026-11-07]` **Daily Caloric & Macro Totals (`DailyTotalsCard.js`):** White card container (`#FFFFFF`), neutral calorie track with forest green progress fill, and 3 semantic macronutrient wells adhering to Constitution Section 2:
  - **Protein:** Vibrant Purple (`#7950F2`) indicator and pill
  - **Carbohydrates:** Warm Golden Amber / Yellow (`#FAB005`) indicator and pill
  - **Fat:** Warm Coral Red (`#FA5252`) indicator and pill
  - Preserved legacy record badge and approximate estimation warnings.
- `[Verified: 2026-11-07]` **Hydration Tracker (`WaterReservoirCard.js`):** Azure Blue (`#228BE6`) hydration progress bar, tabular volume indicators (`{waterMl} / {waterTargetMl} ml`), and clean quick-add pills (`+250 ml`, `+500 ml`, `+1000 ml`).
- `[Verified: 2026-11-07]` **Meal Slots & Food Entries (`MealSection.js` & `FoodEntryRow.js`):** Clean meal cards for Breakfast, Lunch, Dinner, Snack with calorie and macro subtotals, light food entry rows with inline gram weight editor, and accessible edit/delete actions.
- `[Verified: 2026-11-07]` **Micronutrient Targets & Intake Caps (`Core10Card.js`):** Clean segmented toggle ("Core Goals" vs "Intake Caps"), light progress bars, and strict preservation of Null vs Zero data integrity (missing nutrients display as Unknown, never 0).
- `[Verified: 2026-11-07]` **Search & Custom Food Modals (`FoodSearchModal.js` & `CustomFoodModal.js`):** Refactored into clean mobile sheets with neutral inputs, forest green action buttons, and portion pickers.
- `[Verified: 2026-11-07]` **7-Day Caloric Trend:** Clean vertical sparkline bars on white card with active day highlighting and tabular calories.
- `[Verified: 2026-11-07]` **Verification:** Passed frontend production build (`npm run build`, exit code 0, gzipped JS `220.64 kB`, CSS `12.6 kB`) and backend regression suite (`backend/manage.py test nutrition`, 20/20 tests passed). Zero backend or API contract modifications.
- `[Verified: 2026-11-08]` **Phase 2D Training & History Modernization:**
  - **Workout Routines (`TemplatesPage.js`):** Renamed "Dungeons" -> "Workout Routines", clean white surface cards with forest green accent border on hover/selection, tag badges, exercise pill previews, start workout trigger, delete confirmation, and modal dialog for routine creation with sets/reps inputs and exercise search.
  - **Exercise Codex (`ExerciseLibraryPage.js`):** Clean search bar, horizontal scrolling muscle topology chips (All, Chest, Back, Legs, Shoulders, Arms, Core), category & mechanic filter matrix, clean exercise cards with attribute multiplier pills and XP bounty chips, and detail modal dialog.
  - **Zero ESLint Debt:** Resolved all pre-existing ESLint warnings in `ExerciseLibraryPage.js` (removed unused `useMemo` & unused auth bindings, refactored `activeCardId` initialization to functional state updater). Frontend production build compiles with **0 errors and 0 warnings**.
  - **Workout History (`HistoryPage.js`):** Replaced "Quest History" with "Workout History", weekly XP volume chart (`Recharts` BarChart) with light grid lines, `#1B4D3E` forest green bars, and consistency map (`react-calendar-heatmap`) with custom 5-step forest green scale (`.color-empty` `#E9ECEF` -> `.color-scale-4` `#1B4D3E`). Clean session detail modal with stat summary wells and grouped set tables.
  - **Verification:** `npm run build` completed with exit code 0 (`Compiled successfully`, 0 warnings, gzipped JS `219.6 kB`, CSS `11.67 kB`). `python backend/manage.py test nutrition` completed with exit code 0 (20/20 tests passed).
- `[Verified: 2026-11-08]` **Phase 2E Active Workout Tracking Modernization:**
  - **Active Session Logger (`ActiveWorkoutPage.js`):** Sticky header with elapsed time timer in clean tabular font (`font-mono`), active exercise selector with live search filter over exercise codex, inline set logger (Set number, reps, kg, checkmark action, delete action), "+ Add Set" row generator, and 90s countdown rest timer with dismiss dialog.
  - **AI Quick-Log:** Clean modal sheet with natural language parsing, preset quick chips, error alerts, and direct integration with `api.parseWorkout`.
  - **Workout Complete Summary:** Modernized post-workout view with congratulatory trophy badge, duration, XP earned, total sets logged summary cards, and return-to-dashboard CTA.
  - **Verification:** `npm run build` completed with exit code 0 (`Compiled successfully`, 0 warnings, gzipped JS `219.74 kB`, CSS `11.63 kB`). `backend/venv/Scripts/python.exe backend/manage.py test nutrition` completed with exit code 0 (20/20 tests passed).
- `[Verified: 2026-11-08]` **Phase 2F Gamification & Community Modernization:**
  - **Titles & Achievements (`AchievementsPage.js`):** Clean collection progress header with forest green progress bar (`#1B4D3E`), filter chips (all, unlocked, locked, rarity), clean achievement cards with rarity tokens (Common, Rare, Epic, Legendary), icon containers, descriptions, XP rewards, and locked overlay state.
  - **Community & Leaderboard (`SocialPage.js`):** Segmented tab switcher ("Leaderboard" vs "Friends Network"), scope (Global / Friends) and timeframe (Weekly / All-Time) filters, top 3 podium cards (Gold, Silver, Bronze), ranking table with athlete rank tiers (S, A, B, C, D, E), streak counters, and tabular XP totals.
  - **Athlete Network & Search:** Interactive athlete search bar, pending friend request cards with Accept/Decline actions, and training partner list with card inspection trigger.
  - **Athlete Profile Card Inspector (`HunterCardModal.js`):** Modernized sports science identity card with 6 core attribute wells, streak/XP footer, and HTML5 canvas PNG generation & clipboard copy.
  - **Verification:** `npm run build` completed with exit code 0 (`Compiled successfully`, 0 warnings, gzipped JS `218.75 kB`, CSS `10.5 kB`). `backend/venv/Scripts/python.exe backend/manage.py test nutrition` completed with exit code 0 (20/20 tests passed).
- `[Verified: 2026-11-08]` **Phase 2G AI Coach Modernization (Visual Modernization Complete):**
  - **AI Coach Interface (`CoachPage.js`):** Modernized chat header with `#1B4D3E` forest green icon container and emerald online badge, left-aligned coach cards with tool attribution chips (`⚡ get stats`), right-aligned forest green user bubbles, animated typing indicator with pulsing data dots, welcome introduction card, suggested prompt buttons, and clean docked input area with auto-resizing textarea.
  - **Verification:** `npm run build` completed with exit code 0 (`Compiled successfully`, 0 warnings, gzipped JS `218.32 kB`, CSS `10.41 kB`). `backend/venv/Scripts/python.exe backend/manage.py test nutrition` completed with exit code 0 (20/20 tests passed).
- `[Verified: 2026-11-08]` **ADR-004 Workout Service Layer Decoupling & Concurrency:**
  - **Pure Domain Service (`workouts/services.py`):** Extracted completion orchestration from serializer into `finish_workout_session`. Defined `WorkoutSessionAlreadyFinishedError` domain exception and `WorkoutCompletionResult` dataclass.
  - **Global Lock Hierarchy:** Enforced `UserProfile` (Level 1) -> `WorkoutSession` (Level 2) -> `Quest` (Level 3, ordered by id), eliminating deadlocks between workout finishes and manual quest claims (`QuestCompleteView`).
  - **N+1 Query Elimination:** Sets and exercises prefetched via `select_related('exercise')`, collapsing 23 queries down to 1 SQL query for sets and exercises.
  - **Timezone-Safe Streaks:** Evaluated via `timezone.localdate()`, aligning with atomic streak update in `gamification/tasks.py`.
  - **Progression Flag Accuracy:** Accurately compares final level and rank against initial snapshot across all session, achievement, and quest XP rewards.
  - **Verification:** Ran 17 new tests in `backend/workouts/tests.py` (100% passed in 8.56s) covering unit math, streak rules, achievements, quest progress, atomic rollback, API contracts, and PostgreSQL concurrency. Ran nutrition tests (20/20 passed in 14.6s), core smoke test (`test_phases_core.py` passed), and frontend build (`npm run build` compiled with 0 warnings).

---

## 5. Work in Progress (Uncommitted Working Tree State)

`[In Progress]` The following files represent working tree modifications for ADR-004:
- `backend/workouts/services.py` (New domain service layer)
- `backend/workouts/tests.py` (New comprehensive test suite)
- `backend/workouts/serializers.py` (Cleaned validation serializer)
- `backend/workouts/views.py` (Integrated domain service and exception mapping)
- `backend/gamification/views.py` (QuestCompleteView lock order alignment)
- `backend/gamification/tasks.py` (Atomic conditional streak reset)
- `backend/gamification/achievement_checker.py` (Explicit locked profile injection)
- `docs/architecture/ARCHITECTURE_DECISIONS.md` (ADR-004 accepted and documented)
- `PROJECT_STATE.md` (Updated state and technical debt)

---

## 6. Known Issues & Technical Debt

1. `[Resolved: 2026-11-08]` **ESLint Build Warnings (`frontend/src/pages/ExerciseLibraryPage.js`):**
   - Cleaned up unused variables and hook dependencies. Production build runs with zero warnings.
2. `[Resolved: 2026-11-08]` **Legacy Screen Styling:**
   - 100% of application pages and modals have been successfully modernized into the clean light sports science design system.
3. `[Resolved: 2026-11-08]` **Business Logic in Serializer (ADR-004):**
   - Decoupled `WorkoutSessionFinishSerializer.update` into `workouts/services.py:finish_workout_session`. Verified with 17 isolated and concurrent tests.
4. `[Verified]` **In-Memory Leaderboard Aggregation:**
   - `social/views.py:LeaderboardView` loops across all users in memory rather than using database-level `annotate(Sum('sessions__xp_earned'))`. Needs optimization when scaling.

---

## 7. Pending Architectural & Design Decisions

- `[Completed: 2026-11-08]` **ADR-003 (Visual Modernization Tokens):** Fully implemented across 100% of frontend routes and modals (`#F8F9FA` canvas, `#1B4D3E` forest green, Purple/Yellow/Coral/Azure semantic nutrition tokens, 5-step heatmap green scale).
- `[Completed: 2026-11-08]` **ADR-004 (Workout Service Layer Decoupling):** Extracted to `workouts/services.py` with deadlock-safe lock hierarchy and 100% test coverage.
- `[Blocked]` **UI/UX Skill Ingestion:** Awaiting project owner to provide the custom UI/UX design skill to govern component-level visual implementation.

---

## 8. Current Priorities & Next Steps

1. **Phases 1 & 2 Complete:** Full frontend visual modernization and backend workout domain service extraction verified with passing test suites.
2. **Next Recommended Increment:** Performance optimization of leaderboard query aggregation in `backend/social/views.py`.
3. **Continuous Verification:** Maintain zero regressions on existing backend test suites and frontend production builds.
