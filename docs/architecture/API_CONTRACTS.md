# ASCEND — API Contracts & Integration Guide

This document defines the verified API endpoints, request/response contracts, and data types exposed by the Django REST Framework backend to the React frontend.

---

## 1. Global API Conventions

- **Base URL:** `/api/` (Default local: `http://localhost:8000/api`)
- **Authentication:** Bearer token in HTTP header: `Authorization: Bearer <access_token>`
- **Token Lifespan:** Access tokens valid for 60 minutes; refresh tokens valid for 7 days.
- **Content-Type:** `application/json`
- **Error Format:** Standard DRF JSON structure:
  ```json
  {
    "detail": "Descriptive error message"
  }
  ```
  or field-level validation errors:
  ```json
  {
    "field_name": ["This field is required."]
  }
  ```

---

## 2. Authentication Endpoints (`/api/auth/`)

### `POST /api/auth/register/`
Creates a new athlete account and initializes their `UserProfile`.
- **Request Body:**
  ```json
  {
    "username": "athlete1",
    "email": "athlete@example.com",
    "password": "secure_password",
    "fitness_goal": "strength",        // "strength" | "endurance" | "flexibility"
    "experience_level": "intermediate" // "beginner" | "intermediate" | "advanced"
  }
  ```
- **Response (201 Created):**
  ```json
  {
    "tokens": { "access": "...", "refresh": "..." },
    "user": { "id": 1, "username": "athlete1", "email": "athlete@example.com" },
    "profile": {
      "level": 1, "xp": 0, "rank": "E", "current_streak": 0,
      "stat_str": 0, "stat_vit": 0, "stat_agi": 0, "stat_end": 0, "stat_flx": 0, "stat_per": 0
    }
  }
  ```

### `POST /api/auth/login/`
Authenticates user and returns JWT pair.
- **Request Body:** `{ "username": "...", "password": "..." }`
- **Response (200 OK):** `{ "access": "...", "refresh": "..." }`

### `GET /api/auth/me/`
Returns authenticated user details and full `UserProfile`.

---

## 3. Exercise Codex Endpoints (`/api/exercises/`)

### `GET /api/exercises/`
Query parameters: `?search=`, `?category=`, `?muscle_group=`, `?equipment=`, `?stat=`.
- **Response (200 OK):**
  ```json
  [
    {
      "id": 12,
      "name": "Barbell Bench Press",
      "category": "strength",
      "equipment": "barbell",
      "muscle_group": "chest",
      "primary_muscles": ["pectorals"],
      "secondary_muscles": ["triceps", "anterior deltoids"],
      "instructions": ["Lie on bench...", "Lower bar smoothly..."],
      "stat_str": 1.5,
      "default_stat": "STR"
    }
  ]
  ```

---

## 4. Workout Endpoints (`/api/workouts/`)

### `GET /api/workouts/templates/` & `POST /api/workouts/templates/`
Manages reusable workout routines.

### `POST /api/workouts/sessions/`
Starts an active workout session.
- **Request Body:** `{ "template_id": 1, "name": "Push Day" }`
- **Response (201 Created):** WorkoutSession detail object with `is_active: true`.

### `POST /api/workouts/sessions/{id}/sets/`
Logs a set to an active session.
- **Request Body:**
  ```json
  {
    "exercise_id": 12,
    "set_number": 1,
    "reps": 10,
    "weight_kg": 80.0,
    "duration_seconds": null
  }
  ```

### `PATCH /api/workouts/sessions/{id}/finish/`
Completes an active session, awarding XP and evaluating achievements.
- **Request Body:** `{ "notes": "Felt strong on bench." }`
- **Response (200 OK):**
  ```json
  {
    "id": 45,
    "name": "Push Day",
    "duration_minutes": 52,
    "xp_earned": 180,
    "leveled_up": false,
    "ranked_up": false,
    "new_rank": null,
    "new_level": null,
    "new_achievements": []
  }
  ```

### `GET /api/workouts/dashboard/`
Returns aggregated athlete workout metrics: `total_sessions`, `total_xp_earned`, `total_volume_kg`, `week_sessions`, `week_xp`, `recent_sessions`, `daily_counts` (last 7 days).

---

## 5. Nutrition Endpoints (`/api/nutrition/`)

### `GET /api/nutrition/today/` & `GET /api/nutrition/day/?date=YYYY-MM-DD`
Retrieves full nutritional breakdown for the specified date.
- **Response (200 OK):**
  ```json
  {
    "date": "2026-11-01",
    "water_ml": 2250,
    "totals": {
      "calories": 2420.5,
      "protein_g": 165.2,
      "carbs_g": 280.4,
      "fat_g": 72.1,
      "fiber_g": 34.0
    },
    "core10": [
      {
        "nutrient_code": "FE",
        "nutrient_name": "Iron",
        "amount": 16.5,
        "unit": "mg",
        "target": 19.0,
        "pct_of_target": 86.8
      }
    ],
    "entries": [
      {
        "id": 104,
        "food_item_id": 892,
        "food_name": "Oatmeal, cooked",
        "meal_type": "breakfast",
        "serving_amount": 1.0,
        "portion_description": "1 cup",
        "gram_weight": 234.0,
        "calories": 158.0,
        "protein_g": 6.0,
        "carbs_g": 28.0,
        "fat_g": 3.2
      }
    ]
  }
  ```

### `GET /api/nutrition/foods/search/?q={query}&limit=20`
Trigram fuzzy search returning matched foods and their available household portion units.

### `POST /api/nutrition/entries/`
Logs a meal entry. Requires `food_item_id`, `meal_type` (`breakfast`|`lunch`|`dinner`|`snack`), `serving_amount`, and optional `portion_id`.

### `POST /api/nutrition/water/`
Increments or updates water consumption: `{ "water_ml_delta": 250, "date": "2026-11-01" }`.

---

## 6. Gamification Endpoints (`/api/gamification/`)

### `GET /api/gamification/quests/today/`
Returns active daily and weekly quests for the authenticated athlete.

### `POST /api/gamification/quests/{id}/complete/`
Completes an active quest, awarding XP and evaluating rank progression.

### `GET /api/gamification/achievements/`
Returns all system achievements annotated with user unlock status (`unlocked: boolean`, `unlocked_at: ISO string`).

---

## 7. Social & Community Endpoints (`/api/social/`)

### `GET /api/social/leaderboard/?scope=global|friends&timeframe=weekly|all_time`
Returns ranked athletes with XP totals, current level, rank tier, streak, and `is_self` indicator.

### `GET /api/social/friends/`
Returns accepted friends, incoming pending requests, and outgoing pending requests.

### `POST /api/social/friends/request/`
Sends a connection request: `{ "username": "target_athlete" }`.

---

## 8. AI Coach Endpoints (`/api/ai/`)

### `POST /api/ai/parse-workout/`
Parses freeform training text into structured sets.
- **Request Body:** `{ "text": "3 sets bench press 80kg 10 reps" }`
- **Response (200 OK):**
  ```json
  {
    "exercises": [
      {
        "exercise_name": "bench press",
        "sets": [{ "set_number": 1, "weight_kg": 80.0, "reps": 10, "duration_seconds": null }]
      }
    ]
  }
  ```

### `POST /api/ai/coach/`
Multi-turn conversational performance coach with tool access.
- **Request Body:** `{ "messages": [{ "role": "user", "content": "How was my training volume this week?" }] }`
- **Response (200 OK):** `{ "reply": "...", "tools_used": ["get_recent_sessions"] }`
- **Authentication:** Required. The Coach can only access read-only data owned by the authenticated request user.
- **Policy:** Requests must be fitness-related and about the current user. Unrelated, cross-user, prompt-injection, malformed, or instruction-disclosure requests return `400` with `{ "detail": "..." }`.

