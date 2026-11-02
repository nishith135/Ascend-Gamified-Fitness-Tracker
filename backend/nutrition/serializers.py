from rest_framework import serializers
from django.utils import timezone
from .models import NutritionLog, FoodItem, FoodPortion, FoodLogEntry


class NutritionLogSerializer(serializers.ModelSerializer):
    water_percent = serializers.IntegerField(read_only=True)
    calorie_percent = serializers.IntegerField(read_only=True)

    class Meta:
        model = NutritionLog
        fields = [
            'id',
            'date',
            'calories',
            'protein_g',
            'carbs_g',
            'fat_g',
            'water_ml',
            'calorie_target',
            'protein_target_g',
            'carbs_target_g',
            'fat_target_g',
            'water_target_ml',
            'water_percent',
            'calorie_percent',
            'notes',
            'updated_at',
        ]
        read_only_fields = ['id', 'updated_at']


class QuickLogSerializer(serializers.Serializer):
    water_ml_delta = serializers.IntegerField(required=False, default=0)
    calories_delta = serializers.IntegerField(required=False, default=0)
    protein_g_delta = serializers.IntegerField(required=False, default=0)
    carbs_g_delta = serializers.IntegerField(required=False, default=0)
    fat_g_delta = serializers.IntegerField(required=False, default=0)


class FoodPortionSerializer(serializers.ModelSerializer):
    class Meta:
        model = FoodPortion
        fields = ['id', 'description', 'gram_weight', 'sort_order']


class FoodSearchSerializer(serializers.ModelSerializer):
    portions = FoodPortionSerializer(many=True, read_only=True)
    is_custom = serializers.SerializerMethodField()

    class Meta:
        model = FoodItem
        fields = [
            'id',
            'name',
            'brand',
            'data_quality',
            'is_custom',
            'calories_kcal',
            'protein_g',
            'carbs_g',
            'fat_g',
            'portions',
        ]

    def get_is_custom(self, obj):
        return obj.source == 'user'


class FoodLogEntrySerializer(serializers.ModelSerializer):
    food_name = serializers.CharField(source='food.name', read_only=True)
    food_source = serializers.CharField(source='food.source', read_only=True)
    portion_description = serializers.CharField(source='portion.description', read_only=True, default='')
    is_approximate = serializers.SerializerMethodField()
    nutrients = serializers.SerializerMethodField()

    class Meta:
        model = FoodLogEntry
        fields = [
            'id',
            'meal',
            'food',
            'food_name',
            'food_source',
            'portion',
            'portion_description',
            'quantity',
            'grams',
            'amount_method',
            'is_approximate',
            'nutrients',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def get_is_approximate(self, obj):
        return (
            obj.amount_method == 'estimated'
            or obj.food.data_quality in ['approximate', 'user']
        )

    def get_nutrients(self, obj):
        g = obj.grams
        factor = g / 100.0
        f = obj.food
        return {
            'calories_kcal': round(f.calories_kcal * factor, 2) if f.calories_kcal is not None else None,
            'protein_g': round(f.protein_g * factor, 2) if f.protein_g is not None else None,
            'carbs_g': round(f.carbs_g * factor, 2) if f.carbs_g is not None else None,
            'fat_g': round(f.fat_g * factor, 2) if f.fat_g is not None else None,
        }


class FoodLogEntryCreateSerializer(serializers.Serializer):
    date = serializers.DateField(required=False, default=timezone.localdate)
    food_id = serializers.IntegerField()
    meal = serializers.ChoiceField(choices=FoodLogEntry.MEAL_CHOICES)
    portion_id = serializers.IntegerField(required=False, allow_null=True)
    quantity = serializers.FloatField(required=False, allow_null=True, min_value=0.01)
    grams = serializers.FloatField(required=False, allow_null=True, min_value=0.1)
    amount_method = serializers.ChoiceField(choices=FoodLogEntry.AMOUNT_METHOD_CHOICES, default='weighed')

    def validate(self, attrs):
        food_id = attrs['food_id']
        request = self.context.get('request')
        user = request.user if request else None

        try:
            food = FoodItem.objects.get(id=food_id)
        except FoodItem.DoesNotExist:
            raise serializers.ValidationError({'food_id': 'Food item not found.'})

        # Tenant isolation
        if food.owner_id is not None and (not user or food.owner_id != user.id):
            raise serializers.ValidationError({'food_id': 'Food item not found or inaccessible.'})

        attrs['food'] = food

        portion_id = attrs.get('portion_id')
        quantity = attrs.get('quantity')
        grams = attrs.get('grams')

        if portion_id:
            try:
                portion = FoodPortion.objects.get(id=portion_id, food=food)
            except FoodPortion.DoesNotExist:
                raise serializers.ValidationError({'portion_id': 'Portion does not belong to this food.'})

            if not quantity:
                raise serializers.ValidationError({'quantity': 'Quantity is required when a portion is selected.'})

            attrs['portion'] = portion
            attrs['grams'] = round(portion.gram_weight * quantity, 2)
            if attrs.get('amount_method') == 'weighed':
                attrs['amount_method'] = 'portion'
        else:
            if not grams or grams <= 0:
                raise serializers.ValidationError({'grams': 'Grams must be a positive number.'})
            attrs['portion'] = None
            attrs['quantity'] = None

        return attrs
