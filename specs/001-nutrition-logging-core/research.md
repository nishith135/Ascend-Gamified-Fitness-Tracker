# Phase 0 Research: Nutrition Logging Core

## 1. Trigram Typo-Tolerant Food Search with PostgreSQL `pg_trgm`

### Decision
- Create a dedicated Django migration (e.g., `0006_enable_trigram_extension.py`) using `django.contrib.postgres.operations.TrigramExtension()`.
- Add `django.contrib.postgres` to `INSTALLED_APPS` in `backend/ascend/settings.py`.
- Add a GIN trigram index to `FoodItem.name` in a subsequent migration (e.g. `0007_fooditem_trigram_index.py`):
  ```python
  from django.contrib.postgres.indexes import GinIndex

  GinIndex(
      fields=['name'],
      name='fooditem_name_trgm_gin',
      opclasses=['gin_trgm_ops'],
  )
  ```
- Implement search ranking using Django's `TrigramSimilarity`:
  ```python
  from django.contrib.postgres.search import TrigramSimilarity
  from django.db.models import Q

  queryset = FoodItem.objects.filter(
      Q(owner__isnull=True) | Q(owner=user)
  ).annotate(
      similarity=TrigramSimilarity('name', query)
  ).filter(
      Q(similarity__gte=0.2) | Q(name__icontains=query)
  ).order_by('-similarity', 'name')[:25]
  ```

### Rationale
- Standard `icontains` fails on typos (e.g., "bannana", "chiken"). Trigram indexing scales sub-millisecond across 7,800+ food items in PostgreSQL.
- Hybrid filter (`similarity >= 0.2 | name__icontains`) ensures both typo-tolerance and exact substring matches (e.g. "egg") are returned promptly.

### Alternatives Considered
- `FullTextSearch` (`SearchVector`): Good for documents, poor for short ingredient strings with typographical misspellings.
- In-memory Python Levenshtein / Fuse.js: Requires loading thousands of items into client/server memory; does not scale with pagination.

---

## 2. Object Visibility and Multi-Tenant Privacy

### Decision
- Enforce the visibility rule in all food queries:
  ```python
  visible_filter = Q(owner__isnull=True) | Q(owner=request.user)
  ```
- Custom food endpoint:
  ```python
  # When creating custom food:
  food = FoodItem.objects.create(
      source="user",
      source_id=f"user_{request.user.id}_{uuid.uuid4().hex[:12]}",
      name=cleaned_name,
      owner=request.user,
      data_quality="user",
      ...
  )
  ```
- Write explicit test cases in `backend/nutrition/tests/test_ownership.py`:
  - User A creates custom food "Secret Protein Mix".
  - User B searches for "Secret Protein Mix" $\rightarrow$ 0 results.
  - User B attempts direct GET/PATCH on User A's custom food $\rightarrow$ 404 / 403.
  - User B attempts to view or delete User A's `FoodLogEntry` $\rightarrow$ 404 / 403.

### Rationale
- Upholds Principle 3 ("Ownership and privacy") and Principle 7 ("Test what matters").
- Public foods (`owner=NULL`) are shared reference data. Custom foods (`owner=User`) are isolated per user.

---

## 3. Dynamic Nutrition Totals Math with NULL Invariants

### Decision
- **Formula**: For each logged entry:
  $$\text{entry\_nutrient} = \text{food\_nutrient\_per\_100g} \times \frac{\text{grams}}{100.0}$$
- **Missing Value Invariant**:
  - If `food_nutrient_per_100g` is `NULL`, it is **unknown**, NOT `0.0`.
  - In aggregate totals:
    - `total_amount = sum(valid_entries)`
    - `foods_reporting = count(entries where food_nutrient is not null)`
    - `foods_total = count(all entries for the day)`
    - If `foods_reporting == 0`, total is `null` (or unknown), never `0.0`.
    - If `0 < foods_reporting < foods_total`, total is flagged as partial: `"reflects X of Y foods"`.
- **Approximate Flag**:
  - If any entry has `amount_method == "estimated"` OR the food has `data_quality in ["approximate", "user"]`, the meal/daily subtotal is flagged with `is_approximate = true`.
- **Legacy Fallback**:
  - If date has 0 `FoodLogEntry` rows, return stored `NutritionLog` integer totals marked with `is_legacy = true`.
  - If date has $\ge 1$ `FoodLogEntry` row, ignore stored integer fields and compute live from entries.

### Rationale
- Directly implements Principle 1 ("Honesty over precision"): estimates never masquerade as exact counts, missing nutrients are never zeroed, and confidence levels are transparently displayed.

---

## 4. Custom Food Per-Serving Conversion to 100g Basis

### Decision
- When user enters nutrients per serving:
  - Input: `serving_name` (e.g. "1 bowl"), `serving_weight_g` (mandatory > 0), `calories`, `protein_g`, `carbs_g`, `fat_g`.
  - Conversion to standard 100g base for `FoodItem`:
    $$\text{nutrient\_per\_100g} = \text{serving\_nutrient} \times \frac{100.0}{\text{serving\_weight\_g}}$$
  - Automatically create an initial `FoodPortion` record:
    ```python
    FoodPortion.objects.create(
        food=food_item,
        description=serving_name or "1 serving",
        gram_weight=serving_weight_g,
        sort_order=1
    )
    ```

### Rationale
- Maintains database normalization: all `FoodItem` nutrient columns consistently store values per 100g.
- Provides immediate household portion logging for the user's custom food.

---

## 5. Anonymous Search Miss Aggregation

### Decision
- Normalized string helper: `cleaned_query = query.strip().lower()[:200]`.
- Upsert logic using atomic DB update:
  ```python
  from django.db.models import F

  # Atomic upsert
  miss, created = FoodSearchMiss.objects.get_or_create(query=cleaned_query)
  if not created:
      FoodSearchMiss.objects.filter(pk=miss.pk).update(
          times_searched=F('times_searched') + 1,
          last_seen=timezone.now()
      )
  ```
- No user identifier, IP address, or session token is captured or stored on `FoodSearchMiss`.

### Rationale
- Satisfies P2 requirement while rigorously protecting user privacy.

---

## 6. Seed Command for Adult Targets (ICMR-NIN RDA 2020)

### Decision
- Create `backend/nutrition/management/commands/seed_nutrient_targets.py`.
- Source citation: `"ICMR - National Institute of Nutrition (NIN) Recommended Dietary Allowances and Estimated Average Requirements for Indians (2020)"`.
- Map the Core 10 micronutrients and limits:
  - Iron: 19 mg (male) / 29 mg (female)
  - Calcium: 1000 mg
  - Magnesium: 385 mg (male) / 325 mg (female)
  - Potassium: 3500 mg
  - Zinc: 17 mg (male) / 13.2 mg (female)
  - Vitamin D: 15 µg (600 IU)
  - Vitamin B12: 2.2 µg
  - Folate: 300 µg
  - Vitamin C: 80 mg (male) / 65 mg (female)
  - Vitamin A: 1000 µg (male) / 840 µg (female)
  - Fiber: 30 g (goal)
  - Sodium: 2000 mg (limit / cap)
  - Added Sugars: 25 g (limit / cap)
  - Saturated Fat: 20 g (limit / cap)
- Command is idempotent: uses `update_or_create` on `(nutrient, sex, age_min, age_max)`.

### Rationale
- Upholds Principle 2 ("No source, no value"). Every value contains an explicit cited table and reference year.

---

## 7. Repeatable Staging-to-Upsert Management Commands

### Decision
- Create management commands:
  - `load_foods`: Loads reference foods into `FoodItem` from standard source files (e.g. CSV/JSON in `backend/nutrition/data/`) with count reconciliation.
  - `load_portions`: Loads reference household portions into `FoodPortion` with count reconciliation.
- Commands log: `Read X rows from source -> Validated Y rows -> Upserted Z rows (created A, updated B). Reconciliation check: (Z == expected) -> OK`.

### Rationale
- Fulfills Principle 6 ("Data pipelines are repeatable and idempotent"). Replaces manual, one-off SQL loads.

