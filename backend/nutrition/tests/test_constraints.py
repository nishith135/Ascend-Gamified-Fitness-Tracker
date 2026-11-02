from django.test import TestCase
from django.contrib.auth.models import User
from django.db import IntegrityError, transaction
from django.utils import timezone
from nutrition.models import FoodItem, FoodPortion, FoodLogEntry, NutritionLog


class DatabaseConstraintsTestCase(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="password")
        self.log = NutritionLog.objects.create(user=self.user, date=timezone.localdate())
        self.food = FoodItem.objects.create(
            source="test",
            source_id="101",
            name="Test Apple",
            data_quality="reference",
        )

    def test_foodportion_grams_positive_constraint(self):
        """FoodPortion gram_weight must be strictly greater than 0."""
        with transaction.atomic():
            with self.assertRaises(IntegrityError):
                FoodPortion.objects.create(
                    food=self.food,
                    description="Zero portion",
                    gram_weight=0,
                )

        with transaction.atomic():
            with self.assertRaises(IntegrityError):
                FoodPortion.objects.create(
                    food=self.food,
                    description="Negative portion",
                    gram_weight=-50.0,
                )

    def test_foodlogentry_grams_positive_constraint(self):
        """FoodLogEntry grams must be strictly greater than 0."""
        with transaction.atomic():
            with self.assertRaises(IntegrityError):
                FoodLogEntry.objects.create(
                    log=self.log,
                    food=self.food,
                    meal="breakfast",
                    grams=0,
                    amount_method="weighed",
                )

        with transaction.atomic():
            with self.assertRaises(IntegrityError):
                FoodLogEntry.objects.create(
                    log=self.log,
                    food=self.food,
                    meal="breakfast",
                    grams=-10.0,
                    amount_method="weighed",
                )

    def test_fooditem_user_foods_have_owner_constraint(self):
        """FoodItem with source='user' must have an owner."""
        with transaction.atomic():
            with self.assertRaises(IntegrityError):
                FoodItem.objects.create(
                    source="user",
                    source_id="orphan_user_food",
                    name="Orphan Custom Food",
                    owner=None,
                )

    def test_uniq_fooditem_source_source_id(self):
        """(source, source_id) must be unique."""
        with transaction.atomic():
            with self.assertRaises(IntegrityError):
                FoodItem.objects.create(
                    source="test",
                    source_id="101",
                    name="Duplicate Test Apple",
                )

    def test_uniq_foodportion_food_description(self):
        """(food, description) must be unique."""
        FoodPortion.objects.create(
            food=self.food,
            description="1 medium",
            gram_weight=150.0,
        )
        with transaction.atomic():
            with self.assertRaises(IntegrityError):
                FoodPortion.objects.create(
                    food=self.food,
                    description="1 medium",
                    gram_weight=180.0,
                )

