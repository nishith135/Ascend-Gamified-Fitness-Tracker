# ASCEND — System Architecture & Data Flow

This document details the verified runtime architecture, application topology, and cross-boundary data flows in the ASCEND repository.

---

## 1. High-Level System Architecture

```
                       ┌────────────────────────────────────────────────────────┐
                       │                     CLIENT TIER                        │
                       │  React 19 + React Router v6 + Tailwind CSS 3.4         │
                       │  (SPA hosted on dev server / static web server)        │
                       └───────────────────────────┬────────────────────────────┘
                                                   │ HTTPS / REST (JWT Bearer)
                                                   ▼
                       ┌────────────────────────────────────────────────────────┐
                       │                    API GATEWAY / WSGI                  │
                       │  Django REST Framework 3.15 + SimpleJWT Auth Interceptor│
                       └───────────┬─────────────────────────────┬──────────────┘
                                   │                             │
                                   ▼                             ▼
   ┌───────────────────────────────────────────────┐ ┌──────────────────────────────────────────┐
   │             CORE BUSINESS LOGIC               │ │           ASYNCHRONOUS ENGINE            │
   │  accounts    - UserProfile & RPG Stats        │ │  Celery 5.4 Worker + Celery Beat         │
   │  exercises   - Exercise Directory & Stats     │ │  Redis Broker                            │
   │  workouts    - Sessions, Set Logs, Templates  │ │                                          │
   │  gamification- Quests, Titles, Streaks        │ │  Tasks:                                  │
   │  nutrition   - Foods, Portions, Core 10 RDA   │ │  - reset_daily_quests_task               │
   │  social      - Friendship Graph, Leaderboard  │ │  - check_daily_streaks_task              │
   │  ai          - Workout Parser & AI Coach      │ │                                          │
   └───────────────────────┬───────────────────────┘ └──────────────────┬───────────────────────┘
                           │                                            │
                           ▼                                            ▼
                       ┌────────────────────────────────────────────────────────┐
                       │                   PERSISTENCE LAYER                    │
                       │  PostgreSQL with pg_trgm extension                     │
                       │  - Trigram fuzzy text index on food items              │
                       │  - Relational constraints & user tenant isolation      │
                       └────────────────────────────────────────────────────────┘
```

---

## 2. Verified Backend Architecture

### 2.1 Django Application Structure
The backend is structured into seven decoupled domain apps inside `backend/`:

1. **`accounts`**: User lifecycle and athlete profile management.
   - `UserProfile`: One-to-one extension of Django's `auth.User`. Stores athlete progression (`level`, `xp`, `rank`, `current_streak`, `last_workout_date`) and the six fitness attributes (`stat_str`, `stat_vit`, `stat_agi`, `stat_end`, `stat_flx`, `stat_per`).
   - Signal: Automatically provisions and synchronizes `UserProfile` upon `User` creation via `post_save`.
2. **`exercises`**: Public exercise codex.
   - `Exercise`: Reference dataset (120+ exercises) capturing category, mechanics, equipment, primary/secondary muscles (JSON), instructions (JSON), and stat multipliers per exercise.
3. **`workouts`**: Workout execution and routine management.
   - `WorkoutTemplate` & `TemplateExercise`: Reusable routines with target sets/reps and exercise ordering.
   - `WorkoutSession` & `SetLog`: Active and completed workout logs recording weight (`weight_kg`), repetitions (`reps`), and timed intervals (`duration_seconds`).
4. **`gamification`**: Motivation and adherence engine.
   - `Quest`: Dynamic daily and weekly challenges with quantitative targets and XP rewards.
   - `Achievement` & `UserAchievement`: Seeded achievement titles (common, rare, epic, legendary) awarded on workout milestones.
5. **`nutrition`**: Clinical-grade nutrition tracking.
   - `FoodItem`: Reference food dictionary (USDA Foundation) and custom user foods.
   - `FoodPortion`: Household portion weights for gram normalization.
   - `FoodLogEntry`: Individual meal logs tagged by meal type and date.
   - `NutritionLog`: Daily user snapshot storing water consumption (`water_ml`) and daily target caches.
   - `Nutrient` & `NutrientTarget`: Reference micronutrient definitions and ICMR-NIN RDA 2020 daily targets.
   - `FoodSearchMiss`: Query logging for search quality auditing.
   - `nutrition/services.py`: Dedicated service layer performing all daily totals, macro calculations, and Core 10 RDA aggregation.
6. **`social`**: Athlete community and social engagement.
   - `Friendship`: Directed friendship relationship graph (`pending`, `accepted`, `declined`).
   - `LeaderboardView`: Rolling 7-day and all-time XP aggregation.
7. **`ai`**: Intelligent assistant and natural language processing.
   - Stateless service without database models.
   - `client.py`: Multi-provider abstraction (Anthropic, OpenAI, Groq, Ollama).
   - `tools.py`: Safe read-only tool functions (`get_hunter_profile`, `get_recent_sessions`, `search_exercises`) executed by the coach agent.

---

## 3. Verified Frontend Architecture

### 3.1 Routing & Navigation (`frontend/src/App.js`)
All primary views are protected behind an authentication barrier (`ProtectedRoute`) and wrapped in an application shell (`AppLayout`):
- Top App Bar: User context, quick actions, and page title.
- View Container: Mobile-constrained main viewport (`md:max-w-md md:mx-auto`).
- Bottom Navigation Bar: Persistent 6-tab navigation (`Dashboard`, `Exercises`, `Nutrition`, `Social`, `Coach`, `Achievements`).

### 3.2 Global State & Context Providers
1. **`AuthProvider` (`context/AuthContext.js`):** Manages user authentication state, token initialization, and login/logout methods.
2. **`SystemNotificationProvider` (`context/SystemNotificationContext.js`):** Global event bus managing gamification toast alerts, level-up overlays, and achievement popups.
3. **`ApiService` (`services/api.js`):** Singleton HTTP client handling JWT injection, automatic 401 refresh token rotation, and error normalization.

---

## 4. End-to-End Data Flows

### 4.1 Workout Completion & Progression Flow
```
[User taps "Finish Workout"]
           │
           ▼
[POST /api/workouts/sessions/{id}/finish/]
           │
           ▼ (Inside Database Transaction)
1. Mark WorkoutSession.finished_at = now()
2. Calculate total volume (sum(weight * reps)) and duration
3. Compute XP: 50 base + (sets * 10) + volume_bonus + duration_bonus
4. Increment UserProfile stats based on exercise default_stat multipliers
5. Evaluate UserProfile XP: trigger level-up and rank-up if threshold crossed
6. Evaluate milestone rules in achievement_checker.py -> unlock UserAchievement
7. Update athlete current_streak based on last_workout_date
           │
           ▼
[Return Response: { session, leveled_up, ranked_up, new_achievements }]
           │
           ▼
[Frontend: Triggers LevelUpOverlay or AchievementPopup via SystemNotificationContext]
```

### 4.2 Nutrition Logging & Macro Computation Flow
```
[User searches food: "rolled oats"]
           │
           ▼
[GET /api/nutrition/foods/search/?q=rolled+oats]
           │
           ▼
[PostgreSQL Trigram Word Similarity Query against FoodItem.name]
           │
           ▼
[User selects portion (e.g. 1 cup = 81g) & meal type -> POST /api/nutrition/entries/]
           │
           ▼
[Backend: FoodLogEntry created; nutrition.services.calculate_daily_totals() executed]
           │
           ▼
[Aggregates calories, macros, and Core 10 micronutrients normalized to grams]
           │
           ▼
[Frontend: Renders updated DailyTotalsCard and Core10Card with server-authoritative numbers]
```

---

## 5. Architectural Distinctions: Verified vs. Planned

| Architectural Area | Verified Implementation (Current) | Planned Architecture (Modernization) |
|---|---|---|
| **Theme / Design Tokens** | Dark theme tokens (`obsidian-void`, `monarch-crimson`) in `tailwind.config.js` | Warm off-white surface tokens, forest green primary, and semantic macro colors |
| **Workout Service Layer** | Business logic embedded in `WorkoutSessionFinishSerializer.update` | Extraction to dedicated `workouts/services.py:finish_workout_session` |
| **AI System Prompt** | Heavy Solo Leveling anime roleplay in `ai/views.py` | Professional high-performance athletic coaching persona |
| **Leaderboard Aggregation**| In-memory loop aggregation across active users | Database query aggregation (`annotate`) with Redis caching |
| **UI Primitive System** | Hand-rolled bespoke buttons and modals | Clean, accessible primitives aligned with `.agents/skills/baseline-ui/` |

