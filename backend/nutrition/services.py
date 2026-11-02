import uuid
from django.contrib.postgres.search import TrigramSimilarity, TrigramWordSimilarity
from django.db.models import F, Q
from django.utils import timezone
from .models import (
    FoodItem,
    FoodPortion,
    FoodLogEntry,
    FoodSearchMiss,
    Nutrient,
    NutrientTarget,
    NutritionLog,
)


def record_search_miss(query: str) -> None:
    """Anonymously record or increment search misses for queries with 0 results."""
    cleaned = query.strip().lower()[:200]
    if not cleaned:
        return
    miss, created = FoodSearchMiss.objects.get_or_create(query=cleaned)
    if not created:
        FoodSearchMiss.objects.filter(pk=miss.pk).update(
            times_searched=F('times_searched') + 1,
            last_seen=timezone.now(),
        )


def search_foods(query: str, user, limit: int = 25):
    """
    Search foods using typo-tolerant PostgreSQL Trigram word similarity and substring matching,
    restricted to public reference foods (owner is NULL) and custom foods owned by the user.
    """
    cleaned = query.strip()
    if not cleaned:
        return FoodItem.objects.none()

    visible_filter = Q(owner__isnull=True)
    if user and user.is_authenticated:
        visible_filter = visible_filter | Q(owner=user)

    queryset = (
        FoodItem.objects.filter(visible_filter)
        .prefetch_related('portions')
        .annotate(
            similarity=TrigramSimilarity('name', cleaned),
            word_similarity=TrigramWordSimilarity(cleaned, 'name'),
        )
        .filter(
            Q(word_similarity__gte=0.3)
            | Q(similarity__gte=0.15)
            | Q(name__icontains=cleaned)
        )
        .order_by('-word_similarity', '-similarity', 'name')[:limit]
    )

    results = list(queryset)
    if not results:
        record_search_miss(cleaned)

    return results


def create_custom_food(user, validated_data: dict) -> FoodItem:
    """
    Create a private user custom food.
    Nutrients passed per-serving are normalized to a standard 100g base.
    Also creates a default household portion for the custom food.
    """
    name = validated_data['name'].strip()
    serving_name = validated_data.get('serving_name', '1 serving').strip() or '1 serving'
    serving_weight_g = float(validated_data['serving_weight_g'])

    # Multiplier to scale from per-serving to per-100g
    scale = 100.0 / serving_weight_g

    def scale_val(key):
        val = validated_data.get(key)
        return round(val * scale, 4) if val is not None else None

    food = FoodItem.objects.create(
        source='user',
        source_id=f"user_{user.id}_{uuid.uuid4().hex[:12]}",
        name=name,
        brand=validated_data.get('brand', '').strip(),
        data_quality='user',
        owner=user,
        calories_kcal=scale_val('calories_kcal'),
        protein_g=scale_val('protein_g'),
        carbs_g=scale_val('carbs_g'),
        fat_g=scale_val('fat_g'),
        iron_mg=scale_val('iron_mg'),
        calcium_mg=scale_val('calcium_mg'),
        magnesium_mg=scale_val('magnesium_mg'),
        potassium_mg=scale_val('potassium_mg'),
        zinc_mg=scale_val('zinc_mg'),
        vitamin_d_ug=scale_val('vitamin_d_ug'),
        vitamin_b12_ug=scale_val('vitamin_b12_ug'),
        folate_dfe_ug=scale_val('folate_dfe_ug'),
        vitamin_c_mg=scale_val('vitamin_c_mg'),
        vitamin_a_rae_ug=scale_val('vitamin_a_rae_ug'),
        fiber_g=scale_val('fiber_g'),
        sodium_mg=scale_val('sodium_mg'),
        sugars_g=scale_val('sugars_g'),
        saturated_fat_g=scale_val('saturated_fat_g'),
    )

    FoodPortion.objects.create(
        food=food,
        description=serving_name,
        gram_weight=serving_weight_g,
        sort_order=1,
    )

    return food


def calculate_day_summary(user, target_date) -> dict:
    """
    Compute live dynamic totals, meal grouping, and Core 10 micronutrients
    from FoodLogEntry rows for a user on a given date.
    Treats NULL nutrient values as unknown (never 0.0).
    Provides fallback to legacy stored totals if entries count is 0.
    """
    log, _ = NutritionLog.objects.get_or_create(user=user, date=target_date)
    entries = list(
        FoodLogEntry.objects.filter(log=log)
        .select_related('food', 'portion')
        .order_by('created_at')
    )

    total_entries_count = len(entries)
    is_legacy = False

    # Check for legacy fallback (0 entries, but existing log had nonzero legacy counts)
    if total_entries_count == 0 and (log.calories > 0 or log.protein_g > 0 or log.carbs_g > 0 or log.fat_g > 0):
        is_legacy = True
        summary = {
            'calories': float(log.calories),
            'protein_g': float(log.protein_g),
            'carbs_g': float(log.carbs_g),
            'fat_g': float(log.fat_g),
            'water_ml': log.water_ml,
            'water_target_ml': log.water_target_ml,
            'calorie_target': log.calorie_target,
            'total_entries': 0,
            'approximate_entries_count': 0,
            'is_approximate': False,
            'is_legacy': True,
        }
    else:
        # Dynamic calculation from entries
        cals_sum = 0.0
        prot_sum = 0.0
        carb_sum = 0.0
        fat_sum = 0.0
        approx_count = 0

        for entry in entries:
            f = entry.food
            factor = entry.grams / 100.0
            if f.calories_kcal is not None:
                cals_sum += f.calories_kcal * factor
            if f.protein_g is not None:
                prot_sum += f.protein_g * factor
            if f.carbs_g is not None:
                carb_sum += f.carbs_g * factor
            if f.fat_g is not None:
                fat_sum += f.fat_g * factor

            if entry.amount_method == 'estimated' or f.data_quality in ['approximate', 'user']:
                approx_count += 1

        summary = {
            'calories': round(cals_sum, 1),
            'protein_g': round(prot_sum, 1),
            'carbs_g': round(carb_sum, 1),
            'fat_g': round(fat_sum, 1),
            'water_ml': log.water_ml,
            'water_target_ml': log.water_target_ml,
            'calorie_target': log.calorie_target,
            'total_entries': total_entries_count,
            'approximate_entries_count': approx_count,
            'is_approximate': approx_count > 0,
            'is_legacy': False,
        }

    # Group entries by meal
    meals_dict = {
        'breakfast': {'entries': [], 'subtotal': {'calories': 0.0, 'protein_g': 0.0, 'carbs_g': 0.0, 'fat_g': 0.0, 'is_approximate': False}},
        'lunch': {'entries': [], 'subtotal': {'calories': 0.0, 'protein_g': 0.0, 'carbs_g': 0.0, 'fat_g': 0.0, 'is_approximate': False}},
        'dinner': {'entries': [], 'subtotal': {'calories': 0.0, 'protein_g': 0.0, 'carbs_g': 0.0, 'fat_g': 0.0, 'is_approximate': False}},
        'snack': {'entries': [], 'subtotal': {'calories': 0.0, 'protein_g': 0.0, 'carbs_g': 0.0, 'fat_g': 0.0, 'is_approximate': False}},
    }

    for entry in entries:
        meal_key = entry.meal if entry.meal in meals_dict else 'snack'
        f = entry.food
        factor = entry.grams / 100.0
        entry_cals = round(f.calories_kcal * factor, 1) if f.calories_kcal is not None else None
        entry_prot = round(f.protein_g * factor, 1) if f.protein_g is not None else None
        entry_carb = round(f.carbs_g * factor, 1) if f.carbs_g is not None else None
        entry_fat = round(f.fat_g * factor, 1) if f.fat_g is not None else None
        is_approx = entry.amount_method == 'estimated' or f.data_quality in ['approximate', 'user']

        entry_data = {
            'id': entry.id,
            'food_id': f.id,
            'food_name': f.name,
            'food_source': f.source,
            'meal': entry.meal,
            'portion_id': entry.portion_id,
            'portion_description': entry.portion.description if entry.portion else '',
            'quantity': entry.quantity,
            'grams': entry.grams,
            'amount_method': entry.amount_method,
            'is_approximate': is_approx,
            'nutrients': {
                'calories_kcal': entry_cals,
                'protein_g': entry_prot,
                'carbs_g': entry_carb,
                'fat_g': entry_fat,
            },
            'created_at': entry.created_at.isoformat(),
        }

        meals_dict[meal_key]['entries'].append(entry_data)
        sub = meals_dict[meal_key]['subtotal']
        if entry_cals is not None:
            sub['calories'] = round(sub['calories'] + entry_cals, 1)
        if entry_prot is not None:
            sub['protein_g'] = round(sub['protein_g'] + entry_prot, 1)
        if entry_carb is not None:
            sub['carbs_g'] = round(sub['carbs_g'] + entry_carb, 1)
        if entry_fat is not None:
            sub['fat_g'] = round(sub['fat_g'] + entry_fat, 1)
        if is_approx:
            sub['is_approximate'] = True

    # Core 10 Micronutrients & Limits
    core_nutrients = []
    target_records = list(
        NutrientTarget.objects.select_related('nutrient').order_by('nutrient__display_order')
    )

    # Cache target map: nutrient_key -> target
    targets_by_key = {}
    for t in target_records:
        targets_by_key[t.nutrient.key] = t

    nutrients_tracked = Nutrient.objects.filter(tier__in=['core', 'limit']).order_by('display_order')

    for n in nutrients_tracked:
        reporting_count = 0
        nutrient_sum = 0.0

        for entry in entries:
            f = entry.food
            val = getattr(f, n.key, None)
            if val is not None:
                reporting_count += 1
                nutrient_sum += val * (entry.grams / 100.0)

        t_obj = targets_by_key.get(n.key)
        target_amt = t_obj.amount if t_obj else None
        target_src = t_obj.source if t_obj else ''

        if reporting_count == 0:
            intake = None
            is_unknown = True
            completeness = "Unknown (no foods have data)" if total_entries_count > 0 else "No entries logged"
        else:
            intake = round(nutrient_sum, 2)
            is_unknown = False
            completeness = f"reflects {reporting_count} of {total_entries_count} foods"

        core_nutrients.append({
            'key': n.key,
            'label': n.label,
            'plain_label': n.plain_label,
            'unit': n.unit,
            'tier': n.tier,
            'kind': n.kind,
            'intake': intake,
            'target': target_amt,
            'source': target_src,
            'foods_reporting': reporting_count,
            'foods_total': total_entries_count,
            'data_completeness': completeness,
            'is_unknown': is_unknown,
        })

    return {
        'date': target_date.isoformat(),
        'is_legacy': is_legacy,
        'summary': summary,
        'meals': meals_dict,
        'core_nutrients': core_nutrients,
    }
