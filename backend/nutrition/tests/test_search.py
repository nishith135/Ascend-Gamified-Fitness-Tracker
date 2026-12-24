from django.test import TestCase
from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status
from nutrition.models import FoodItem, FoodPortion, FoodLogEntry, NutritionLog, FoodSearchMiss
from nutrition.services import search_foods


class FoodSearchTestCase(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(username="hunter1", password="password123")
        self.client.force_authenticate(user=self.user)

        self.banana = FoodItem.objects.create(
            source="usda_sr_legacy",
            source_id="09040",
            name="Bananas, raw",
            data_quality="reference",
            calories_kcal=89.0,
            protein_g=1.09,
            carbs_g=22.84,
            fat_g=0.33,
        )
        self.portion = FoodPortion.objects.create(
            food=self.banana,
            description="1 medium (7\" to 7-7/8\" long)",
            gram_weight=118.0,
            sort_order=1,
        )

        self.chicken = FoodItem.objects.create(
            source="usda_sr_legacy",
            source_id="05062",
            name="Chicken, broiler or fryers, breast, meat only, cooked, roasted",
            data_quality="reference",
            calories_kcal=165.0,
            protein_g=31.02,
            carbs_g=0.0,
            fat_g=3.57,
        )

    def test_trigram_typo_search_service(self):
        """Typo 'bannana' should return 'Bananas, raw' in top results."""
        results = search_foods(query="bannana", user=self.user)
        self.assertTrue(len(results) > 0)
        self.assertEqual(results[0].id, self.banana.id)

    def test_search_foods_api_endpoint(self):
        """GET /api/nutrition/foods/search/?q=chiken returns matching chicken food."""
        url = reverse("food-search")
        response = self.client.get(url, {"q": "chiken"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.data.get("results", [])
        self.assertTrue(any(item["id"] == self.chicken.id for item in results))

    def test_create_food_log_entry_with_portion(self):
        """POST /api/nutrition/entries/ resolves portion grams (e.g. 2 x 118g = 236g)."""
        url = reverse("food-entry-create")
        payload = {
            "food_id": self.banana.id,
            "meal": "breakfast",
            "portion_id": self.portion.id,
            "quantity": 2.0,
            "amount_method": "portion",
        }
        response = self.client.post(url, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        entry = FoodLogEntry.objects.get(id=response.data["id"])
        self.assertEqual(entry.grams, 236.0)
        self.assertEqual(entry.meal, "breakfast")
        self.assertEqual(entry.portion_id, self.portion.id)
        self.assertEqual(entry.quantity, 2.0)

    def test_create_food_log_entry_with_exact_grams(self):
        """POST /api/nutrition/entries/ with direct grams input."""
        url = reverse("food-entry-create")
        payload = {
            "food_id": self.chicken.id,
            "meal": "lunch",
            "grams": 150.0,
            "amount_method": "weighed",
        }
        response = self.client.post(url, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        entry = FoodLogEntry.objects.get(id=response.data["id"])
        self.assertEqual(entry.grams, 150.0)
        self.assertIsNone(entry.portion)

    def test_create_food_log_entry_with_estimated_grams(self):
        url = reverse("food-entry-create")
        payload = {
            "food_id": self.banana.id,
            "meal": "breakfast",
            "grams": 100.0,
            "amount_method": "estimated",
        }
        response = self.client.post(url, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        entry = FoodLogEntry.objects.get(id=response.data["id"])
        self.assertEqual(entry.amount_method, "estimated")
        self.assertIs(response.json()["is_approximate"], True)

    def test_anonymous_search_miss_logging(self):
        """Zero-result searches must be recorded anonymously in FoodSearchMiss."""
        url = reverse("food-search")
        miss_query = "Unknown Dragon Fruit Bread"
        
        # Initial search
        resp = self.client.get(url, {"q": miss_query})
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data["count"], 0)

        miss = FoodSearchMiss.objects.get(query=miss_query.lower())
        self.assertEqual(miss.times_searched, 1)

        # Second search increments counter
        resp2 = self.client.get(url, {"q": f"  {miss_query.upper()}  "})
        miss.refresh_from_db()
        self.assertEqual(miss.times_searched, 2)

