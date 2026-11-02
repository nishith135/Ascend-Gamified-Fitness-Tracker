# Quickstart & Validation Guide: Nutrition Logging Core

This guide outlines end-to-end scenarios to validate the implementation of Nutrition Logging Core.

## Prerequisites

1. PostgreSQL database running with connection configured in `backend/.env`.
2. Python virtual environment activated (`venv`).
3. Node.js environment configured in `frontend/`.

---

## 1. Environment & Migration Setup

Run database migrations to ensure `pg_trgm` extension and GIN trigram index are applied:

```bash
cd backend
python manage.py migrate
python manage.py seed_nutrients
python manage.py seed_nutrient_targets
```

Verify that `makemigrations --check` reports zero unapplied changes:
```bash
python manage.py makemigrations --check
```

---

## 2. Test Execution

Run the automated test suite targeting ownership isolation, database constraints, trigram search, and nutrient math:

```bash
cd backend
python manage.py test nutrition
```

### Key Automated Tests Validated
- `test_ownership`: Confirms User B cannot view User A's custom foods or edit User A's log entries.
- `test_constraints`: Confirms negative/zero grams in `FoodLogEntry` and `FoodPortion` trigger database integrity errors.
- `test_search_trigram`: Confirms typo queries like `"bannana"` return `"Bananas, raw"`.
- `test_nutrient_totals_with_nulls`: Confirms NULL nutrients are excluded from calculations and counted properly in data completeness strings (never zeroed).

---

## 3. End-to-End User Verification Scenarios

### Scenario 1: Typo-Tolerant Food Search & Portion Logging
1. Sign in as a test hunter.
2. Navigate to `/nutrition`.
3. Type `"bannana"` in the food search bar.
4. Verify `"Bananas, raw"` appears in top results.
5. Select `"1 medium"`, set quantity to `2`, select `"Breakfast"`, and click **Log Food**.
6. Verify entry appears under Breakfast with `~236g` and calculated calories/macros.

### Scenario 2: Missing Food & Custom Creation
1. Search for a fictional food item (e.g. `"Mega Shadow Protein Bar"`).
2. Confirm search returns zero results and displays `"No foods found"`.
3. Click **Add Custom Food**.
4. Enter Name, Serving Name (`"1 bar"`), Serving Grams (`60`), Calories (`220`), Protein (`20`), Carbs (`22`), Fat (`6`).
5. Save and verify the food is immediately logged.
6. Verify via an incognito window as a second user that searching for `"Mega Shadow Protein Bar"` returns zero results (tenant privacy).

### Scenario 3: Approximate Logging & Honesty Indicators
1. Add an item with the **"Estimated by eye"** toggle enabled.
2. Verify the entry card displays an `"Approximate"` badge.
3. Verify the daily totals header shows `"Totals reflect estimated entries"`.

### Scenario 4: Core 10 Micronutrient Honesty
1. Expand the **Core 10 Micronutrients** panel.
2. Verify nutrients with missing values across logged foods state `"Unknown (no foods have data)"` and do not display `0%`.
3. Verify nutrients with partial data show `"reflects X of Y foods"`.
4. Verify each target shows its citation: `ICMR-NIN RDA 2020`.

### Scenario 5: Decommissioned Quick-Add & Water Preservation
1. Verify legacy `+Shake` and `+Meal 550 kcal` buttons are absent from the page.
2. Click `+250ml Mana (Water)` and confirm water reservoir increases correctly.

