from django.test import TestCase
from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status
from nutrition.models import FoodItem, FoodLogEntry, NutritionLog
from nutrition.services import search_foods


class OwnershipAndTenantIsolationTestCase(TestCase):
    def setUp(self):
        self.user_a = User.objects.create_user(username="hunter_a", password="password_a")
        self.user_b = User.objects.create_user(username="hunter_b", password="password_b")

        self.client_a = APIClient()
        self.client_a.force_authenticate(user=self.user_a)

        self.client_b = APIClient()
        self.client_b.force_authenticate(user=self.user_b)

        # User A creates a custom food
        self.custom_food_a = FoodItem.objects.create(
            source="user",
            source_id="user_a_custom_1",
            name="Hunter A Secret Shadow Elixir",
            owner=self.user_a,
            data_quality="user",
            calories_kcal=250.0,
            protein_g=40.0,
            carbs_g=10.0,
            fat_g=2.0,
        )

        # Log for User A
        self.log_a = NutritionLog.objects.create(user=self.user_a, date="2026-11-01")
        self.entry_a = FoodLogEntry.objects.create(
            log=self.log_a,
            food=self.custom_food_a,
            meal="lunch",
            grams=100.0,
            amount_method="weighed",
        )

    def test_custom_food_search_isolation(self):
        """User B must never find User A's custom foods via search."""
        # User A finds their own custom food
        results_a = search_foods("Shadow Elixir", self.user_a)
        self.assertTrue(any(f.id == self.custom_food_a.id for f in results_a))

        # User B searches for exact same term -> 0 results
        results_b = search_foods("Shadow Elixir", self.user_b)
        self.assertFalse(any(f.id == self.custom_food_a.id for f in results_b))

        # API endpoint check for User B
        url = reverse("food-search")
        resp = self.client_b.get(url, {"q": "Shadow Elixir"})
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        results = resp.data.get("results", [])
        self.assertFalse(any(f["id"] == self.custom_food_a.id for f in results))

    def test_user_b_cannot_log_user_a_custom_food(self):
        """User B must not be able to log User A's custom food."""
        url = reverse("food-entry-create")
        payload = {
            "food_id": self.custom_food_a.id,
            "meal": "dinner",
            "grams": 100.0,
        }
        resp = self.client_b.post(url, payload, format="json")
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_user_b_cannot_edit_or_delete_user_a_entry(self):
        """User B must receive 404 when attempting to mutate User A's entry."""
        url = reverse("food-entry-detail", kwargs={"pk": self.entry_a.id})
        
        # Patch attempt
        patch_resp = self.client_b.patch(url, {"grams": 200.0}, format="json")
        self.assertEqual(patch_resp.status_code, status.HTTP_404_NOT_FOUND)

        # Delete attempt
        del_resp = self.client_b.delete(url)
        self.assertEqual(del_resp.status_code, status.HTTP_404_NOT_FOUND)

        # Verify entry was not deleted
        self.assertTrue(FoodLogEntry.objects.filter(id=self.entry_a.id).exists())

    def test_custom_food_create_api_requires_serving_grams(self):
        """Custom food creation rejects missing or non-positive serving weight in grams."""
        url = reverse("custom-food-create")
        
        # Missing serving grams
        resp1 = self.client_a.post(url, {
            "name": "Invalid Food",
            "serving_name": "1 bar",
            "calories_kcal": 200,
        }, format="json")
        self.assertEqual(resp1.status_code, status.HTTP_400_BAD_REQUEST)

        # Negative serving grams
        resp2 = self.client_a.post(url, {
            "name": "Invalid Food",
            "serving_name": "1 bar",
            "serving_weight_g": -50,
            "calories_kcal": 200,
        }, format="json")
        self.assertEqual(resp2.status_code, status.HTTP_400_BAD_REQUEST)

        # Valid payload
        resp3 = self.client_a.post(url, {
            "name": "Valid Protein Bar",
            "serving_name": "1 bar",
            "serving_weight_g": 60.0,
            "calories_kcal": 240.0,
            "protein_g": 20.0,
            "carbs_g": 25.0,
            "fat_g": 7.0,
        }, format="json")
        self.assertEqual(resp3.status_code, status.HTTP_201_CREATED)
        self.assertEqual(resp3.data["data_quality"], "user")
        self.assertTrue(resp3.data["is_custom"])

