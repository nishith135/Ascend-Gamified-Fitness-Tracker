# Implementation Plan: Nutrition Logging Core

**Branch**: `001-nutrition-logging-core` | **Date**: 2026-11-01 | **Spec**: [specs/001-nutrition-logging-core/spec.md](file:///c:/Projects/ascend/specs/001-nutrition-logging-core/spec.md)

**Input**: Feature specification from `/specs/001-nutrition-logging-core/spec.md`

## Summary

Deliver the core nutrition tracking workflow for ASCEND. Users can search reference foods (7,800+ USDA foods) using typo-tolerant trigram search, create private custom foods, log foods with household portions or grams, flag approximate/eating-out entries, and view dynamic meal-grouped totals and Core 10 micronutrients with honest "unknown" handling (never defaulting missing values to 0). Legacy quick-add preset buttons are decommissioned while retaining water tracking.

---

## Technical Context

**Language/Version**: Python 3.11+, JavaScript (ES6+ / React 18)

**Primary Dependencies**: Django 4.x, Django REST Framework, PostgreSQL with `pg_trgm`, React, Axios

**Storage**: PostgreSQL with relational constraints (`CHECK`, `UNIQUE`, `FOREIGN KEY`), GIN Trigram index on `FoodItem.name`

**Testing**: Django `TestCase` (`python manage.py test nutrition`), Jest / React Testing Library

**Target Platform**: Linux/Windows Web Server, Mobile-responsive Web Client

**Project Type**: Web Application (Django backend + React frontend)

**Performance Goals**:
- Food search responses in <100ms across 7,800+ rows using GIN trigram index.
- Dynamic daily totals recomputed and rendered in <500ms on log entry mutations.

**Constraints**:
- Existing applied migrations (0001 to 0005) must remain untouched.
- Every query must enforce tenant/owner visibility (`owner IS NULL OR owner = request.user`).
- Missing nutrient values (NULL) must never be converted to 0.

**Scale/Scope**:
- 7,793 reference foods, 14,431 household portions, 36 tracked nutrients per food item.

---

## Constitution Check

*GATE: Evaluated against the ASCEND Project Constitution (v1.0.0).*

| Principle | Compliance Check | Status |
| :--- | :--- | :--- |
| **I. Honesty Over Precision** | NULL nutrients are counted as unknown, never 0.0. "Approximate" badges shown for estimated entries. Totals specify food counts (`reflects X of Y foods`). | **PASS** |
| **II. No Source, No Value** | Core 10 targets seeded from authoritative ICMR-NIN RDA 2020 with citations. No uncited numbers. | **PASS** |
| **III. Ownership & Privacy** | Custom foods have `owner = request.user`. All queries filter `owner IS NULL OR owner = user`. Tests verify cross-user isolation. | **PASS** |
| **IV. Database-Enforced Invariants** | Schema constraints enforce positive grams, positive portion weights, and user-food ownership. | **PASS** |
| **V. Disciplined Migrations** | Enable `pg_trgm` in isolated migration `0006`, add GIN index in `0007`. `makemigrations --check` must pass. No editing applied migrations. | **PASS** |
| **VI. Repeatable Data Pipelines** | Management commands `load_foods` and `load_portions` wrap staging-to-upsert with count reconciliation. | **PASS** |
| **VII. Test What Matters** | Dedicated test suite for ownership isolation, constraints, NULL math, and trigram search. | **PASS** |
| **VIII. Small Scope** | Vertical slice only: search, custom food, logging, daily totals, Core 10, search misses, water preservation. Out-of-scope features omitted. | **PASS** |
| **IX. Security Basics** | Global auth required by default on all nutrition views. Anonymous search miss logging captures no user identifiers. | **PASS** |
| **X. "System" UI Consistency** | Frontend utilizes existing Solo-Leveling RPG UI aesthetic and shared components. Mobile-responsive. | **PASS** |

---

## Project Structure

### Documentation (this feature)

```text
specs/001-nutrition-logging-core/
├── plan.md              # This implementation plan
├── research.md          # Phase 0 research findings
├── data-model.md        # Phase 1 data entities and constraints
├── quickstart.md        # Phase 1 validation scenarios
└── contracts/
    └── nutrition-api.md # API contracts and request/response specifications
```

### Source Code (repository layout)

```text
backend/
├── ascend/
│   └── settings.py                                   # Add django.contrib.postgres to INSTALLED_APPS
└── nutrition/
    ├── migrations/
    │   ├── 0006_enable_trigram_extension.py          # TrigramExtension()
    │   └── 0007_fooditem_trigram_index.py            # GinIndex(fields=['name'], opclasses=['gin_trgm_ops'])
    ├── management/
    │   └── commands/
    │       ├── seed_nutrients.py                     # Existing nutrient dictionary
    │       ├── seed_nutrient_targets.py              # ICMR-NIN RDA 2020 seed command
    │       ├── load_foods.py                         # Idempotent staging-to-upsert foods loader
    │       └── load_portions.py                      # Idempotent staging-to-upsert portions loader
    ├── models.py                                     # FoodItem, FoodPortion, FoodLogEntry, NutrientTarget
    ├── services.py                                   # Totals computation engine, search service
    ├── serializers.py                                # Food search, entry log, custom food serializers
    ├── urls.py                                       # Nutrition API router
    ├── views.py                                      # Search, Daily/Today, Entry, Custom Food, Water views
    └── tests/
        ├── test_ownership.py                         # User A vs User B isolation tests
        ├── test_constraints.py                       # DB constraint enforcement tests
        ├── test_totals_math.py                       # NULL and approximate math verification
        └── test_search.py                            # Typo-tolerance and miss logging tests

frontend/
└── src/
    ├── pages/
    │   └── NutritionPage.js                          # Refactored nutrition dashboard
    ├── components/
    │   └── nutrition/
    │       ├── FoodSearchModal.js                    # Search with typo-tolerance & quick-log
    │       ├── CustomFoodModal.js                    # Custom food creation form (mandatory grams)
    │       ├── MealSection.js                        # Meal-grouped entries (Breakfast, Lunch, etc.)
    │       ├── FoodEntryRow.js                       # Individual entry row with edit/delete
    │       ├── DailyTotalsCard.js                    # Dynamic macros and approximate honesty badge
    │       ├── Core10Card.js                         # Core 10 micronutrient targets and "X of Y" badges
    │       └── WaterReservoirCard.js                 # Mana (water) tracker
    └── services/
        └── api.js                                    # Nutrition API client endpoints
```

**Structure Decision**: Web application layout preserving the existing backend (`backend/nutrition/`) and frontend (`frontend/src/`) separation, organizing new UI components into a dedicated `components/nutrition/` folder.

---

## Complexity Tracking

> No constitutional violations or unwarranted complexity introduced. All additions leverage existing PostgreSQL features (`pg_trgm`, `GinIndex`) and existing Django models without extra infrastructure.
