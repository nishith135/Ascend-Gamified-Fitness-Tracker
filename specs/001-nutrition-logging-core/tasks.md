# Tasks: Nutrition Logging Core

**Input**: Design documents from `specs/001-nutrition-logging-core/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/nutrition-api.md`, `quickstart.md`)

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/nutrition-api.md`

**Organization**: Tasks are organized into sequential Setup and Foundational phases, followed by User Story phases in priority order (US1–US4 P1, US5–US7 P2) and a final Polish phase.

---

## Format: `- [ ] [TaskID] [P?] [Story?] Description with file path`

- **[P]**: Parallelizable (independent files, no incomplete prerequisites)
- **[Story]**: User story identifier ([US1] to [US7])
- All paths are explicit and relative to project root.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Configure database extensions and PostgreSQL search indexing.

- [X] T001 Add `django.contrib.postgres` to `INSTALLED_APPS` in `backend/ascend/settings.py`
- [X] T002 Create isolated migration `backend/nutrition/migrations/0006_enable_trigram_extension.py` with `django.contrib.postgres.operations.TrigramExtension()`
- [X] T003 Create migration `backend/nutrition/migrations/0007_fooditem_trigram_index.py` adding `GinIndex(fields=['name'], name='fooditem_name_trgm_gin', opclasses=['gin_trgm_ops'])` to `FoodItem` in `backend/nutrition/models.py`

---

## Phase 2: Foundational (Data Pipelines & Constraint Tests)

**Purpose**: Seed reference targets, build repeatable staging-to-upsert commands, and verify schema constraints.

- [X] T004 [P] Implement `seed_nutrient_targets` management command in `backend/nutrition/management/commands/seed_nutrient_targets.py` to seed Core 10 and limit targets with citation `"ICMR - National Institute of Nutrition (NIN) Recommended Dietary Allowances and Estimated Average Requirements for Indians (2020)"`
- [X] T005 [P] Implement `load_foods` management command in `backend/nutrition/management/commands/load_foods.py` to wrap idempotent staging-to-upsert for `FoodItem` with row count reconciliation against source data
- [X] T006 [P] Implement `load_portions` management command in `backend/nutrition/management/commands/load_portions.py` to wrap idempotent staging-to-upsert for `FoodPortion` with row count reconciliation against source data
- [X] T007 Implement database constraint tests in `backend/nutrition/tests/test_constraints.py` validating `foodportion_grams_positive (gram_weight > 0)`, `foodlogentry_grams_positive (grams > 0)`, and `uniq_fooditem_source_source_id`

**Checkpoint**: Foundation ready. Database migrations, seed commands, data pipelines, and constraint tests pass.

---

## Phase 3: User Story 1 - Search and Log Food (Priority: P1) 🎯 MVP

**Goal**: A user can search foods by name with typo-tolerance, select household portions or grams, and log entries to a meal.

**Independent Test**: Search for `"bannana"`, select `"Bananas, raw"`, pick `"1 medium"`, set quantity `2`, log to Breakfast, and verify entry is created under Breakfast with calculated grams (`236g`).

### Tests for User Story 1
- [X] T008 [P] [US1] Write search and portion logging unit tests in `backend/nutrition/tests/test_search.py` verifying `TrigramSimilarity` returns `"Bananas, raw"` for typo `"bannana"` and portion quantity scaling math is accurate

### Implementation for User Story 1
- [X] T009 [US1] Implement food search query service in `backend/nutrition/services.py` with `TrigramSimilarity('name', query)` and tenant visibility filter `Q(owner__isnull=True) | Q(owner=user)`
- [X] T010 [P] [US1] Implement `FoodSearchSerializer`, `FoodPortionSerializer`, and `FoodLogEntryCreateSerializer` in `backend/nutrition/serializers.py`
- [X] T011 [US1] Implement `FoodSearchView` (`GET /api/nutrition/foods/search/`) and `FoodLogEntryCreateView` (`POST /api/nutrition/entries/`) in `backend/nutrition/views.py` and register routes in `backend/nutrition/urls.py`
- [X] T012 [P] [US1] Add `searchFoods` and `createFoodEntry` API client methods in `frontend/src/services/api.js`
- [X] T013 [US1] Implement `FoodSearchModal.js` in `frontend/src/components/nutrition/FoodSearchModal.js` featuring typo-tolerant search input, portions dropdown, quantity multiplier, and gram weight override

**Checkpoint**: User Story 1 is functional and testable as an MVP increment.

---

## Phase 4: User Story 2 - Add Missing Custom Food (Priority: P1)

**Goal**: When search returns no results, the user can create a private custom food with mandatory serving grams and core macros.

**Independent Test**: Search for a non-existent food, click "Add Custom Food", enter name, serving name (`"1 scoop"`), mandatory serving weight (`32g`), and macros (130 kcal, 24g P, 3g C, 2g F). Verify it saves with `source="user"`, `owner=request.user`, `data_quality="user"`, and is invisible to other users.

### Tests for User Story 2
- [X] T014 [P] [US2] Write multi-tenant isolation unit tests in `backend/nutrition/tests/test_ownership.py` verifying User A's custom food cannot be viewed, searched, or edited by User B

### Implementation for User Story 2
- [X] T015 [US2] Implement `CustomFoodCreateSerializer` in `backend/nutrition/serializers.py` requiring `serving_weight_g > 0`, validating non-negative macronutrients, and converting serving nutrients to standard 100g base
- [X] T016 [US2] Implement `CustomFoodCreateView` (`POST /api/nutrition/foods/custom/`) in `backend/nutrition/views.py` creating `FoodItem` with `source="user"`, `owner=request.user`, `data_quality="user"` and an associated default `FoodPortion`
- [X] T017 [P] [US2] Add `addCustomFood` API client method in `frontend/src/services/api.js`
- [X] T018 [US2] Implement `CustomFoodModal.js` in `frontend/src/components/nutrition/CustomFoodModal.js` with System theme styling and mandatory serving weight in grams

**Checkpoint**: User Story 2 is functional. Custom foods can be created and logged privately.

---

## Phase 5: User Story 3 - Approximate Logging (Priority: P1)

**Goal**: A user can log an eating-out or unmeasured meal as "estimated by eye", displaying honesty badges on entries and daily totals.

**Independent Test**: Log an entry with `amount_method="estimated"`. Verify the entry card displays an `"Approximate"` badge and the day's totals header displays `"Totals reflect estimated entries"`.

### Tests for User Story 3
- [X] T019 [P] [US3] Write unit tests in `backend/nutrition/tests/test_totals_math.py` verifying entries with `amount_method="estimated"` propagate `is_approximate=True` to meal subtotals and daily summaries

### Implementation for User Story 3
- [X] T020 [US3] Update `FoodLogEntryCreateSerializer` in `backend/nutrition/serializers.py` to validate `amount_method` choices (`weighed`, `portion`, `estimated`) with default `weighed`
- [X] T021 [US3] Add "Estimated by eye" checkbox toggle in `frontend/src/components/nutrition/FoodSearchModal.js` and render approximate indicator badge in `frontend/src/components/nutrition/FoodEntryRow.js`

**Checkpoint**: User Story 3 is functional. Estimation is transparently tracked.

---

## Phase 6: User Story 4 - Daily Meal Grouping and Dynamic Totals (Priority: P1)

**Goal**: Users view daily entries grouped by meal. Totals are computed live from entries, excluding NULLs, with fallback display for legacy records.

**Independent Test**: Log two foods under Breakfast and one under Lunch. Verify daily totals match entry sums. Delete one entry and confirm totals update immediately. View a historical date with 0 entries and verify legacy numbers display with `"Legacy record (no item breakdown)"`.

### Tests for User Story 4
- [X] T022 [P] [US4] Write unit tests in `backend/nutrition/tests/test_totals_math.py` verifying dynamic entry scaling (`value * grams / 100`), NULL exclusion (never 0.0), and legacy record fallback

### Implementation for User Story 4
- [X] T023 [US4] Implement daily aggregation service in `backend/nutrition/services.py` calculating meal subtotals (Breakfast, Lunch, Dinner, Snack), daily totals, approximate counts, and legacy fallback logic
- [X] T024 [US4] Implement `DayNutritionView` (`GET /api/nutrition/day/?date=YYYY-MM-DD`) and update `TodayNutritionView` (`GET /api/nutrition/today/`) in `backend/nutrition/views.py` returning full meal-grouped payload per contract
- [X] T025 [US4] Implement `FoodLogEntryDetailView` (`PATCH /api/nutrition/entries/<id>/`, `DELETE /api/nutrition/entries/<id>/`) in `backend/nutrition/views.py` with strict user ownership validation
- [X] T026 [P] [US4] Add `getDayNutrition`, `updateFoodEntry`, and `deleteFoodEntry` client methods in `frontend/src/services/api.js`
- [X] T027 [US4] Implement `MealSection.js`, `FoodEntryRow.js`, and `DailyTotalsCard.js` in `frontend/src/components/nutrition/` displaying meal subtotals, edit/delete actions, and dynamic macro progress bars

**Checkpoint**: User Story 4 is functional. Daily dashboard computes dynamic totals from entries.

---

## Phase 7: User Story 5 - Core 10 Micronutrients and Intake Limits (Priority: P2)

**Goal**: Users view Core 10 micronutrients against ICMR-NIN RDA 2020 targets and limit nutrient caps with honest "reflects X of Y foods" completeness.

**Independent Test**: Log 3 foods where only 2 have iron data and none have vitamin D data. Verify iron total shows `"reflects 2 of 3 foods"` with citation, and vitamin D shows `"Unknown (no foods have data)"` instead of 0 mcg.

### Tests for User Story 5
- [X] T028 [P] [US5] Write unit tests in `backend/nutrition/tests/test_core10.py` verifying Core 10 nutrient aggregation, limit nutrient classification (`kind="limit"`), and citation formatting

### Implementation for User Story 5
- [X] T029 [US5] Implement Core 10 calculation service in `backend/nutrition/services.py` joining `NutrientTarget` for ICMR-NIN RDA 2020 and generating `"reflects X of Y foods"` completeness strings
- [X] T030 [US5] Implement `Core10Card.js` in `frontend/src/components/nutrition/Core10Card.js` displaying nutrient progress bars, goal vs limit badges, and citation sources

**Checkpoint**: User Story 5 is functional. Core 10 micronutrients display with full data transparency.

---

## Phase 8: User Story 6 - Anonymous Search Miss Logging (Priority: P2)

**Goal**: Searches that yield zero results are recorded anonymously to identify missing foods without compromising user privacy.

**Independent Test**: Search for `"tempeh bacon"` with 0 results. Check `FoodSearchMiss` table and verify `query="tempeh bacon"`, `times_searched=1`, and zero user references stored.

### Tests for User Story 6
- [X] T031 [P] [US6] Write search miss unit test in `backend/nutrition/tests/test_search.py` verifying zero-result search upserts normalized query to `FoodSearchMiss` without user ID

### Implementation for User Story 6
- [X] T032 [US6] Implement anonymous miss recording in `FoodSearchView` (`backend/nutrition/views.py`) using `FoodSearchMiss.objects.get_or_create` and atomic `F('times_searched') + 1`

**Checkpoint**: User Story 6 is functional. Search misses are recorded anonymously.

---

## Phase 9: User Story 7 - Decommission Quick-Add & Rebuild Nutrition Page (Priority: P2)

**Goal**: Rebuild `NutritionPage.js` using System visual language, removing legacy `+Shake` / `+Meal` buttons while preserving water tracking.

**Independent Test**: Visit `/nutrition`. Confirm old quick-add buttons are gone. Add 250ml water and verify Mana reservoir increments.

### Implementation for User Story 7
- [X] T033 [US7] Implement `WaterIntakeView` (`POST /api/nutrition/water/`) in `backend/nutrition/views.py` accepting `water_ml_delta` and returning updated `water_ml` and `water_percent`
- [X] T034 [P] [US7] Implement `WaterReservoirCard.js` in `frontend/src/components/nutrition/WaterReservoirCard.js` with Mana bar styling and quick +250ml / +500ml water buttons
- [X] T035 [US7] Refactor `NutritionPage.js` in `frontend/src/pages/NutritionPage.js` assembling `DailyTotalsCard`, `MealSection` (x4), `Core10Card`, `WaterReservoirCard`, and search/custom modals into a cohesive System-themed layout

**Checkpoint**: User Story 7 is functional. Nutrition page is fully modernized with legacy buttons decommissioned.

---

## Phase 10: Polish & Cross-Cutting Verification

**Purpose**: Final validation, migration hygiene, and regression checks.

- [X] T036 [P] Verify Django migration hygiene: run `python manage.py makemigrations --check` in `backend/` and verify zero ungenerated changes
- [X] T037 Execute full automated test suite `python manage.py test nutrition` in `backend/` and confirm all tests pass
- [X] T038 Execute end-to-end quickstart validation scenarios defined in `specs/001-nutrition-logging-core/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational (Phase 2)**: Depends on Phase 1 (migrations applied). BLOCKS all user stories.
- **User Story 1 (Phase 3 - MVP)**: Depends on Phase 2. Delivers core food search and entry logging.
- **User Story 2 (Phase 4)**: Depends on Phase 2 and US1 serializer foundation.
- **User Story 3 (Phase 5)**: Depends on US1 entry creation flow.
- **User Story 4 (Phase 6)**: Depends on US1, US2, and US3 entry data models.
- **User Story 5 (Phase 7)**: Depends on US4 daily totals engine.
- **User Story 6 (Phase 8)**: Depends on US1 search view.
- **User Story 7 (Phase 9)**: Depends on US1-US5 UI components.
- **Polish (Phase 10)**: Depends on all user stories completed.

```mermaid
graph TD
    P1[Phase 1: Setup] --> P2[Phase 2: Foundational]
    P2 --> US1[Phase 3: US1 Search & Log (MVP)]
    P2 --> US2[Phase 4: US2 Custom Foods]
    US1 --> US3[Phase 5: US3 Approximate Logging]
    US1 & US2 & US3 --> US4[Phase 6: US4 Dynamic Daily Totals]
    US4 --> US5[Phase 7: US5 Core 10 Micronutrients]
    US1 --> US6[Phase 8: US6 Anonymous Misses]
    US4 & US5 --> US7[Phase 9: US7 Page Rebuild & Water]
    US6 & US7 --> P10[Phase 10: Polish & Quickstart]
```

---

## Implementation Strategy

1. **MVP First**: Complete Phase 1 (Setup), Phase 2 (Foundational), and Phase 3 (User Story 1). Validate food search and portion logging independently.
2. **Incremental Delivery**:
   - Add Custom Foods (US2) $\rightarrow$ Validate tenant privacy.
   - Add Approximate Flag (US3) $\rightarrow$ Validate honesty indicators.
   - Add Dynamic Totals & Meal Views (US4) $\rightarrow$ Validate live math and legacy fallback.
   - Add Core 10 & Limits (US5) $\rightarrow$ Validate ICMR-NIN RDA 2020 targets.
   - Add Anonymous Misses (US6) & Water/Page Rebuild (US7) $\rightarrow$ Validate full UX flow.
3. **Final Gate**: Execute Phase 10 validation scenarios from `quickstart.md`.

