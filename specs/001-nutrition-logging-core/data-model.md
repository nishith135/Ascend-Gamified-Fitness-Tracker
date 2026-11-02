# Data Model: Nutrition Logging Core

## Entity Relationship Overview

```mermaid
erDiagram
    User ||--o{ NutritionLog : "has daily logs"
    User ||--o{ FoodItem : "owns custom foods"
    NutritionLog ||--o{ FoodLogEntry : "contains entries"
    FoodItem ||--o{ FoodPortion : "has household measures"
    FoodItem ||--o{ FoodLogEntry : "is logged as"
    FoodPortion ||--o? FoodLogEntry : "optional portion ref"
    Nutrient ||--o{ NutrientTarget : "has daily targets"
```

---

## Existing Models & Enhancements

### 1. `FoodItem` (`backend/nutrition/models.py`)
Stores reference USDA foods and user-created custom foods.

- **Fields**:
  - `id`: AutoField (PK)
  - `source`: CharField(50) — `"usda_sr_legacy"`, `"user"`, `"curated"`
  - `source_id`: CharField(50) — Unique within source (e.g. FDC ID or `user_<id>_<uuid>`)
  - `name`: CharField(500) — Food title/description
  - `brand`: CharField(200, blank)
  - `barcode`: CharField(32, blank, db_index)
  - `data_quality`: CharField(12) — `"reference"`, `"label"`, `"computed"`, `"approximate"`, `"user"`
  - `owner`: ForeignKey(User, null=True, blank=True) — NULL for shared public foods, user FK for private custom foods
  - **Nutrient columns (per 100g)**:
    - Macros: `calories_kcal`, `protein_g`, `fat_g`, `carbs_g`
    - Core 10: `iron_mg`, `calcium_mg`, `magnesium_mg`, `potassium_mg`, `zinc_mg`, `vitamin_d_ug`, `vitamin_b12_ug`, `folate_dfe_ug`, `vitamin_c_mg`, `vitamin_a_rae_ug`
    - Fiber & Omegas: `fiber_g`, `epa_g`, `dha_g`, `ala_approx_g`
    - Limits: `sodium_mg`, `sugars_g`, `saturated_fat_g`, `cholesterol_mg`, `alcohol_g`, `caffeine_mg`
    - Secondary/Advanced: `vitamin_e_mg`, `vitamin_k_ug`, `vitamin_b6_mg`, `thiamin_mg`, `riboflavin_mg`, `niacin_mg`, `pantothenic_acid_mg`, `choline_mg`, `selenium_ug`, `phosphorus_mg`, `copper_mg`, `manganese_mg`
- **Constraints**:
  - `UniqueConstraint(fields=["source", "source_id"], name="uniq_fooditem_source_source_id")`
  - `CheckConstraint(check=(Q(source="user", owner__isnull=False) | (~Q(source="user") & Q(owner__isnull=True))), name="fooditem_user_foods_have_owner")`
- **New Index Addition**:
  - `GinIndex(fields=["name"], name="fooditem_name_trgm_gin", opclasses=["gin_trgm_ops"])`

---

### 2. `FoodPortion` (`backend/nutrition/models.py`)
Household measurement conversions.

- **Fields**:
  - `id`: AutoField (PK)
  - `food`: ForeignKey(FoodItem, on_delete=CASCADE, related_name="portions")
  - `description`: CharField(200) — e.g., `"1 medium (7\" to 7-7/8\" long)"`, `"1 cup, chopped"`
  - `gram_weight`: FloatField (> 0)
  - `sort_order`: PositiveSmallIntegerField(default=0)
- **Constraints**:
  - `UniqueConstraint(fields=["food", "description"], name="uniq_foodportion_food_description")`
  - `CheckConstraint(check=Q(gram_weight__gt=0), name="foodportion_grams_positive")`

---

### 3. `FoodLogEntry` (`backend/nutrition/models.py`)
Itemized food log entry.

- **Fields**:
  - `id`: AutoField (PK)
  - `log`: ForeignKey(NutritionLog, on_delete=CASCADE, related_name="entries")
  - `food`: ForeignKey(FoodItem, on_delete=PROTECT, related_name="log_entries")
  - `meal`: CharField(10, choices=[`"breakfast"`, `"lunch"`, `"dinner"`, `"snack"`])
  - `portion`: ForeignKey(FoodPortion, null=True, blank=True, on_delete=SET_NULL, related_name="log_entries")
  - `quantity`: FloatField(null=True, blank=True) — Multiplier (e.g. 1.5 portions)
  - `grams`: FloatField (> 0) — Actual weight used for calculations
  - `amount_method`: CharField(10, choices=[`"weighed"`, `"portion"`, `"estimated"`], default=`"weighed"`)
  - `created_at`: DateTimeField(auto_now_add=True)
- **Constraints**:
  - `CheckConstraint(check=Q(grams__gt=0), name="foodlogentry_grams_positive")`
  - `CheckConstraint(check=Q(portion__isnull=True) | Q(quantity__isnull=False), name="foodlogentry_portion_needs_quantity")`

---

### 4. `Nutrient` & `NutrientTarget` (`backend/nutrition/models.py`)
Reference dictionary and recommended intake thresholds.

- **`Nutrient`**:
  - `key`: CharField(50, unique) — Maps 1:1 to `FoodItem` field name (e.g., `"iron_mg"`)
  - `label`: CharField(100) — e.g., `"Iron"`
  - `plain_label`: CharField(100) — e.g., `"Energy & oxygen"`
  - `unit`: CharField(10) — `"mg"`, `"µg"`, `"g"`, `"kcal"`
  - `tier`: CharField(10) — `"macro"`, `"core"`, `"limit"`, `"advanced"`
  - `kind`: CharField(10) — `"goal"`, `"limit"`
  - `usda_nutrient_id`: IntegerField(null=True)
  - `display_order`: PositiveSmallIntegerField
- **`NutrientTarget`**:
  - `nutrient`: ForeignKey(Nutrient, on_delete=CASCADE, related_name="targets")
  - `sex`: CharField(6, choices=[`"any"`, `"female"`, `"male"`], default=`"any"`)
  - `age_min`: PositiveSmallIntegerField(default=18)
  - `age_max`: PositiveSmallIntegerField(default=120)
  - `amount`: FloatField (> 0)
  - `source`: CharField(300) — e.g., `"ICMR-NIN RDA 2020, Table 2.1"`
  - `note`: CharField(300, blank)
- **Constraints**:
  - `UniqueConstraint(fields=["nutrient", "sex", "age_min", "age_max"], name="uniq_nutrienttarget_group")`
  - `CheckConstraint(check=Q(amount__gt=0), name="nutrienttarget_amount_positive")`
  - `CheckConstraint(check=Q(age_min__lte=F("age_max")), name="nutrienttarget_age_range_valid")`

---

### 5. `FoodSearchMiss` (`backend/nutrition/models.py`)
Anonymous query miss tracking.

- **Fields**:
  - `id`: AutoField (PK)
  - `query`: CharField(200) — Normalized: trimmed and lowercased
  - `times_searched`: PositiveIntegerField(default=1)
  - `first_seen`: DateTimeField(auto_now_add=True)
  - `last_seen`: DateTimeField(auto_now=True)
- **Constraints**:
  - `UniqueConstraint(fields=["query"], name="uniq_foodsearchmiss_query")`
- **Privacy Guarantee**: No user ID, IP address, or session identifier stored.

---

### 6. `NutritionLog` (`backend/nutrition/models.py`)
Daily container model per user.

- **Fields**:
  - `id`: AutoField (PK)
  - `user`: ForeignKey(User, on_delete=CASCADE)
  - `date`: DateField(default=timezone.now)
  - `water_ml`: PositiveIntegerField(default=0) — Mana tracking
  - `water_target_ml`: PositiveIntegerField(default=3000)
  - Legacy cached counters: `calories`, `protein_g`, `carbs_g`, `fat_g` (Used only for historical dates with 0 entries)
- **Constraints**:
  - `UniqueConstraint(fields=["user", "date"], name="uniq_nutritionlog_user_date")`

