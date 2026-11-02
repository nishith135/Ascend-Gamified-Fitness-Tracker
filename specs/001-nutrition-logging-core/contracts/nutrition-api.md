# API Contracts: Nutrition Logging Core

All endpoints require JWT Bearer Authentication (`Authorization: Bearer <token>`).

---

## 1. Food Search

### `GET /api/nutrition/foods/search/`

Search foods with trigram similarity matching and typo tolerance.

- **Query Parameters**:
  - `q` (string, required): Search query (e.g., `chicken`, `bannana`)
  - `limit` (int, optional, default: 20, max: 50)
- **Permissions**: IsAuthenticated
- **Visibility**: Returns foods where `owner IS NULL` (shared) OR `owner == request.user` (custom).
- **Miss Handling**: If results are empty, automatically upserts the normalized query to `FoodSearchMiss`.

#### Response `200 OK`
```json
{
  "query": "bannana",
  "count": 2,
  "results": [
    {
      "id": 1042,
      "name": "Bananas, raw",
      "brand": "",
      "data_quality": "reference",
      "is_custom": false,
      "calories_kcal": 89.0,
      "protein_g": 1.09,
      "carbs_g": 22.84,
      "fat_g": 0.33,
      "portions": [
        {
          "id": 204,
          "description": "1 medium (7\" to 7-7/8\" long)",
          "gram_weight": 118.0
        },
        {
          "id": 205,
          "description": "1 cup, sliced",
          "gram_weight": 150.0
        }
      ]
    }
  ]
}
```

---

## 2. Create Custom Food

### `POST /api/nutrition/foods/custom/`

Creates a private, user-owned food item.

- **Permissions**: IsAuthenticated
- **Payload Rules**:
  - `name`: string, required (max 500 chars)
  - `serving_name`: string, required (e.g. `"1 scoop"`, `"1 bowl"`)
  - `serving_weight_g`: float, required (> 0)
  - `calories_kcal`: float, required ($\ge 0$)
  - `protein_g`: float, required ($\ge 0$)
  - `carbs_g`: float, required ($\ge 0$)
  - `fat_g`: float, required ($\ge 0$)
  - Optional micronutrients entered per serving.

#### Request Body
```json
{
  "name": "Warrior Whey Chocolate",
  "serving_name": "1 scoop",
  "serving_weight_g": 32.0,
  "calories_kcal": 130.0,
  "protein_g": 24.0,
  "carbs_g": 3.0,
  "fat_g": 2.0
}
```

#### Response `201 Created`
```json
{
  "id": 8501,
  "name": "Warrior Whey Chocolate",
  "data_quality": "user",
  "is_custom": true,
  "calories_kcal": 406.25,
  "protein_g": 75.0,
  "carbs_g": 9.38,
  "fat_g": 6.25,
  "portions": [
    {
      "id": 3105,
      "description": "1 scoop",
      "gram_weight": 32.0
    }
  ]
}
```

---

## 3. Daily Nutrition & Itemized Entries

### `GET /api/nutrition/day/?date=YYYY-MM-DD` (and `GET /api/nutrition/today/`)

Returns meal-grouped entries, dynamic totals, honesty metrics, Core 10 targets, and water tracking for the specified date.

#### Response `200 OK`
```json
{
  "date": "2026-11-01",
  "is_legacy": false,
  "summary": {
    "calories": 2150.5,
    "protein_g": 165.2,
    "carbs_g": 210.0,
    "fat_g": 68.4,
    "water_ml": 2500,
    "water_target_ml": 3000,
    "calorie_target": 2200,
    "total_entries": 4,
    "approximate_entries_count": 1,
    "is_approximate": true
  },
  "meals": {
    "breakfast": {
      "entries": [
        {
          "id": 512,
          "food_id": 1042,
          "food_name": "Bananas, raw",
          "meal": "breakfast",
          "portion_id": 204,
          "portion_description": "1 medium (7\" to 7-7/8\" long)",
          "quantity": 1.0,
          "grams": 118.0,
          "amount_method": "portion",
          "is_approximate": false,
          "nutrients": {
            "calories_kcal": 105.02,
            "protein_g": 1.29,
            "carbs_g": 26.95,
            "fat_g": 0.39
          }
        }
      ],
      "subtotal": {
        "calories": 105.02,
        "protein_g": 1.29,
        "carbs_g": 26.95,
        "fat_g": 0.39,
        "is_approximate": false
      }
    },
    "lunch": { "entries": [], "subtotal": { "calories": 0, "is_approximate": false } },
    "dinner": { "entries": [], "subtotal": { "calories": 0, "is_approximate": false } },
    "snack": { "entries": [], "subtotal": { "calories": 0, "is_approximate": false } }
  },
  "core_nutrients": [
    {
      "key": "iron_mg",
      "label": "Iron",
      "plain_label": "Energy & oxygen",
      "unit": "mg",
      "intake": 14.5,
      "target": 19.0,
      "kind": "goal",
      "source": "ICMR-NIN RDA 2020",
      "foods_reporting": 3,
      "foods_total": 4,
      "data_completeness": "reflects 3 of 4 foods",
      "is_unknown": false
    },
    {
      "key": "vitamin_d_ug",
      "label": "Vitamin D",
      "plain_label": "Sunshine vitamin",
      "unit": "mcg",
      "intake": null,
      "target": 15.0,
      "kind": "goal",
      "source": "ICMR-NIN RDA 2020",
      "foods_reporting": 0,
      "foods_total": 4,
      "data_completeness": "Unknown (no foods have data)",
      "is_unknown": true
    }
  ]
}
```

---

## 4. Manage Food Log Entries

### `POST /api/nutrition/entries/`
Log a food item to a meal.

- **Request Body**:
  ```json
  {
    "date": "2026-11-01",
    "food_id": 1042,
    "meal": "breakfast",
    "portion_id": 204,
    "quantity": 2.0,
    "amount_method": "portion"
  }
  ```
  *(Or if exact grams: `{"food_id": 1042, "meal": "breakfast", "grams": 150.0, "amount_method": "weighed"}`)*
- **Response**: `201 Created` with created entry and recomputed summary.

### `PATCH /api/nutrition/entries/{id}/`
Update portion, quantity, grams, or meal category.

- **Permissions**: Must be owner of the associated `NutritionLog`. (Returns `404` or `403` otherwise).
- **Response**: `200 OK` with updated entry.

### `DELETE /api/nutrition/entries/{id}/`
Remove an entry.

- **Permissions**: Must be owner.
- **Response**: `204 No Content`.

---

## 5. Water Tracking

### `POST /api/nutrition/water/`
Increment or set water intake.

- **Request Body**:
  ```json
  {
    "date": "2026-11-01",
    "water_ml_delta": 250
  }
  ```
- **Response**: `200 OK` with current `water_ml` and `water_percent`.

