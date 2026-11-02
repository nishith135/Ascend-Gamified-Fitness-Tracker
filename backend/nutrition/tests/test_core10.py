from django.test import TestCase
from django.contrib.auth.models import User
from django.core.management import call_command
from datetime import date
from nutrition.models import FoodItem, FoodLogEntry, NutritionLog
from nutrition.services import calculate_day_summary


class Core10MicronutrientsTestCase(TestCase):
    def setUp(self):
        call_command('seed_nutrients', verbosity=0)
        call_command('seed_nutrient_targets', verbosity=0)

        self.user = User.objects.create_user(username="hunter_core10", password="password123")
        self.today = date(2026, 11, 1)
        self.log = NutritionLog.objects.create(user=self.user, date=self.today)

        # Spinach: high iron, calcium, vitamin A, low calories
        self.spinach = FoodItem.objects.create(
            source="test",
            source_id="spinach_1",
            name="Spinach, raw",
            data_quality="reference",
            calories_kcal=23.0,
            iron_mg=2.71,
            calcium_mg=99.0,
            vitamin_a_rae_ug=469.0,
            vitamin_c_mg=28.1,
            sodium_mg=79.0,
        )

        # Salt: high sodium (limit nutrient)
        self.salt = FoodItem.objects.create(
            source="test",
            source_id="salt_1",
            name="Table Salt",
            data_quality="reference",
            calories_kcal=0.0,
            sodium_mg=38758.0,  # 38.7g sodium per 100g
        )

    def test_core_10_aggregation_and_citations(self):
        """Core 10 nutrients reflect correct sum, citations, and 'reflects X of Y' completeness."""
        # Log 100g spinach
        FoodLogEntry.objects.create(
            log=self.log,
            food=self.spinach,
            meal="lunch",
            grams=100.0,
            amount_method="weighed",
        )

        summary = calculate_day_summary(self.user, self.today)
        micros = {m["key"]: m for m in summary["core_nutrients"]}

        # Iron check
        iron = micros.get("iron_mg")
        self.assertIsNotNone(iron)
        self.assertEqual(iron["intake"], 2.71)
        self.assertIn("ICMR", iron["source"])
        self.assertEqual(iron["kind"], "goal")
        self.assertEqual(iron["foods_reporting"], 1)
        self.assertEqual(iron["foods_total"], 1)

    def test_limit_nutrient_classification(self):
        """Limit nutrients like sodium must be classified with kind='limit'."""
        # Log 2g salt (775mg sodium)
        FoodLogEntry.objects.create(
            log=self.log,
            food=self.salt,
            meal="dinner",
            grams=2.0,
            amount_method="weighed",
        )

        summary = calculate_day_summary(self.user, self.today)
        micros = {m["key"]: m for m in summary["core_nutrients"]}

        sodium = micros.get("sodium_mg")
        self.assertIsNotNone(sodium)
        self.assertEqual(sodium["kind"], "limit")
        self.assertEqual(sodium["target"], 2000.0)
        self.assertAlmostEqual(sodium["intake"], 775.16, places=1)

