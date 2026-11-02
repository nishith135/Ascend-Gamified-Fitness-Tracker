from django.test import TestCase
from django.contrib.auth.models import User
from django.core.management import call_command
from django.utils import timezone
from datetime import date
from nutrition.models import FoodItem, FoodPortion, FoodLogEntry, NutritionLog
from nutrition.services import calculate_day_summary


class TotalsMathAndHonestyTestCase(TestCase):
    def setUp(self):
        call_command('seed_nutrients', verbosity=0)
        call_command('seed_nutrient_targets', verbosity=0)
        self.user = User.objects.create_user(username="hunter_math", password="password123")
        self.today = date(2026, 11, 1)

        # Food A: has calories and protein, but NULL iron and NULL vitamin D
        self.food_a = FoodItem.objects.create(
            source="test",
            source_id="math_a",
            name="Chicken Protein",
            data_quality="reference",
            calories_kcal=200.0,
            protein_g=30.0,
            carbs_g=0.0,
            fat_g=5.0,
            iron_mg=1.5,
            vitamin_d_ug=None,  # Unknown
        )

        # Food B: has calories, carbs, iron, but NULL vitamin D
        self.food_b = FoodItem.objects.create(
            source="test",
            source_id="math_b",
            name="Oatmeal Carb",
            data_quality="reference",
            calories_kcal=380.0,
            protein_g=13.0,
            carbs_g=67.0,
            fat_g=7.0,
            iron_mg=4.0,
            vitamin_d_ug=None,  # Unknown
        )

        self.log = NutritionLog.objects.create(
            user=self.user,
            date=self.today,
        )

    def test_dynamic_macro_totals_calculation(self):
        """Totals must sum proportionally based on grams / 100."""
        # 150g Food A: cals = 300, prot = 45, carbs = 0, fat = 7.5
        FoodLogEntry.objects.create(
            log=self.log,
            food=self.food_a,
            meal="lunch",
            grams=150.0,
            amount_method="weighed",
        )
        # 50g Food B: cals = 190, prot = 6.5, carbs = 33.5, fat = 3.5
        FoodLogEntry.objects.create(
            log=self.log,
            food=self.food_b,
            meal="breakfast",
            grams=50.0,
            amount_method="weighed",
        )

        summary = calculate_day_summary(self.user, self.today)
        s = summary["summary"]
        self.assertEqual(s["calories"], 490.0)
        self.assertEqual(s["protein_g"], 51.5)
        self.assertEqual(s["carbs_g"], 33.5)
        self.assertEqual(s["fat_g"], 11.0)
        self.assertEqual(s["total_entries"], 2)
        self.assertFalse(s["is_approximate"])

    def test_approximate_logging_propagation(self):
        """An entry logged as 'estimated' must flag meal and day as approximate."""
        FoodLogEntry.objects.create(
            log=self.log,
            food=self.food_a,
            meal="dinner",
            grams=100.0,
            amount_method="estimated",
        )

        summary = calculate_day_summary(self.user, self.today)
        self.assertTrue(summary["summary"]["is_approximate"])
        self.assertEqual(summary["summary"]["approximate_entries_count"], 1)
        self.assertTrue(summary["meals"]["dinner"]["subtotal"]["is_approximate"])

    def test_null_nutrient_is_unknown_never_zero(self):
        """When none of the logged foods have data for Vitamin D, intake must be None, not 0.0."""
        FoodLogEntry.objects.create(
            log=self.log,
            food=self.food_a,
            meal="lunch",
            grams=100.0,
            amount_method="weighed",
        )
        FoodLogEntry.objects.create(
            log=self.log,
            food=self.food_b,
            meal="lunch",
            grams=100.0,
            amount_method="weighed",
        )

        summary = calculate_day_summary(self.user, self.today)
        micros = {m["key"]: m for m in summary["core_nutrients"]}

        # Iron has data on both foods
        self.assertIsNotNone(micros["iron_mg"]["intake"])
        self.assertEqual(micros["iron_mg"]["foods_reporting"], 2)
        self.assertEqual(micros["iron_mg"]["foods_total"], 2)
        self.assertFalse(micros["iron_mg"]["is_unknown"])

        # Vitamin D is NULL on both foods -> MUST be unknown, never 0.0
        self.assertIsNone(micros["vitamin_d_ug"]["intake"])
        self.assertEqual(micros["vitamin_d_ug"]["foods_reporting"], 0)
        self.assertTrue(micros["vitamin_d_ug"]["is_unknown"])
        self.assertIn("no foods have data", micros["vitamin_d_ug"]["data_completeness"].lower())

    def test_legacy_fallback_for_dates_without_entries(self):
        """Past date with 0 entries but non-zero legacy counters displays as legacy record."""
        past_date = date(2026, 10, 1)
        NutritionLog.objects.create(
            user=self.user,
            date=past_date,
            calories=1850,
            protein_g=140,
            carbs_g=180,
            fat_g=60,
        )

        summary = calculate_day_summary(self.user, past_date)
        self.assertTrue(summary["is_legacy"])
        self.assertEqual(summary["summary"]["calories"], 1850.0)
        self.assertEqual(summary["summary"]["total_entries"], 0)
