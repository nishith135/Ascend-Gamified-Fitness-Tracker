from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from django.utils import timezone
from datetime import timedelta, datetime

from .models import NutritionLog, FoodLogEntry
from .serializers import (
    NutritionLogSerializer,
    QuickLogSerializer,
    FoodSearchSerializer,
    FoodLogEntrySerializer,
    FoodLogEntryCreateSerializer,
)
from .services import (
    search_foods,
    create_custom_food,
    calculate_day_summary,
)


class TodayNutritionView(APIView):
    """
    GET   /api/nutrition/today/ — Full dynamic day view with meals, totals, and Core 10.
    PATCH /api/nutrition/today/ — Update target settings or notes.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        today = timezone.localdate()
        data = calculate_day_summary(request.user, today)
        return Response(data)

    def patch(self, request):
        today = timezone.localdate()
        log, _ = NutritionLog.objects.get_or_create(user=request.user, date=today)
        serializer = NutritionLogSerializer(log, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(calculate_day_summary(request.user, today))
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class DayNutritionView(APIView):
    """
    GET /api/nutrition/day/?date=YYYY-MM-DD
    Returns full day summary for any specific date.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        date_str = request.query_params.get('date')
        if not date_str:
            target_date = timezone.localdate()
        else:
            try:
                target_date = datetime.strptime(date_str, '%Y-%m-%d').date()
            except ValueError:
                return Response(
                    {'error': 'Invalid date format. Expected YYYY-MM-DD.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        data = calculate_day_summary(request.user, target_date)
        return Response(data)


class FoodSearchView(APIView):
    """
    GET /api/nutrition/foods/search/?q=...
    Typo-tolerant trigram search over public USDA foods and user custom foods.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        query = request.query_params.get('q', '').strip()
        limit = int(request.query_params.get('limit', 20))
        limit = max(1, min(limit, 50))

        results = search_foods(query=query, user=request.user, limit=limit)
        serializer = FoodSearchSerializer(results, many=True)
        return Response({
            'query': query,
            'count': len(results),
            'results': serializer.data,
        })


class FoodLogEntryCreateView(APIView):
    """
    POST /api/nutrition/entries/
    Log a food entry to a specific meal (Breakfast, Lunch, Dinner, Snack).
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = FoodLogEntryCreateSerializer(
            data=request.data,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        validated = serializer.validated_data

        target_date = validated.get('date', timezone.localdate())
        log, _ = NutritionLog.objects.get_or_create(user=request.user, date=target_date)

        entry = FoodLogEntry.objects.create(
            log=log,
            food=validated['food'],
            meal=validated['meal'],
            portion=validated.get('portion'),
            quantity=validated.get('quantity'),
            grams=validated['grams'],
            amount_method=validated.get('amount_method', 'weighed'),
        )

        return Response(FoodLogEntrySerializer(entry).data, status=status.HTTP_201_CREATED)


class FoodLogEntryDetailView(APIView):
    """
    PATCH  /api/nutrition/entries/<id>/ — Update quantity/grams/meal
    DELETE /api/nutrition/entries/<id>/ — Delete entry
    """
    permission_classes = [permissions.IsAuthenticated]

    def _get_entry(self, entry_id, user):
        try:
            entry = FoodLogEntry.objects.select_related('log', 'food', 'portion').get(id=entry_id)
            if entry.log.user_id != user.id:
                return None
            return entry
        except FoodLogEntry.DoesNotExist:
            return None

    def patch(self, request, pk):
        entry = self._get_entry(pk, request.user)
        if not entry:
            return Response({'error': 'Entry not found or inaccessible.'}, status=status.HTTP_404_NOT_FOUND)

        if 'meal' in request.data:
            meal = request.data['meal']
            if meal in dict(FoodLogEntry.MEAL_CHOICES):
                entry.meal = meal

        if 'grams' in request.data:
            grams = float(request.data['grams'])
            if grams > 0:
                entry.grams = grams
                entry.portion = None
                entry.quantity = None
                entry.amount_method = 'weighed'

        if 'amount_method' in request.data:
            method = request.data['amount_method']
            if method in dict(FoodLogEntry.AMOUNT_METHOD_CHOICES):
                entry.amount_method = method

        entry.save()
        return Response(FoodLogEntrySerializer(entry).data)

    def delete(self, request, pk):
        entry = self._get_entry(pk, request.user)
        if not entry:
            return Response({'error': 'Entry not found or inaccessible.'}, status=status.HTTP_404_NOT_FOUND)

        entry.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class CustomFoodCreateView(APIView):
    """
    POST /api/nutrition/foods/custom/
    Create a private, user-owned custom food item.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        data = request.data
        name = data.get('name', '').strip()
        serving_weight_g = data.get('serving_weight_g')

        if not name:
            return Response({'name': 'Food name is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if not serving_weight_g or float(serving_weight_g) <= 0:
            return Response(
                {'serving_weight_g': 'Serving weight in grams is required and must be greater than 0.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        food = create_custom_food(request.user, data)
        serializer = FoodSearchSerializer(food)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class WaterIntakeView(APIView):
    """
    POST /api/nutrition/water/
    Record water intake (Mana) for a day.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        delta = int(request.data.get('water_ml_delta', 0))
        date_str = request.data.get('date')
        if date_str:
            try:
                target_date = datetime.strptime(date_str, '%Y-%m-%d').date()
            except ValueError:
                target_date = timezone.localdate()
        else:
            target_date = timezone.localdate()

        log, _ = NutritionLog.objects.get_or_create(user=request.user, date=target_date)
        log.water_ml = max(0, log.water_ml + delta)
        log.save(update_fields=['water_ml'])

        return Response({
            'date': target_date.isoformat(),
            'water_ml': log.water_ml,
            'water_target_ml': log.water_target_ml,
            'water_percent': log.water_percent,
        })


class QuickLogView(APIView):
    """
    Legacy quick-add endpoint preserved for backward compatibility.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = QuickLogSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        today = timezone.localdate()
        log, _ = NutritionLog.objects.get_or_create(user=request.user, date=today)

        log.water_ml = max(0, log.water_ml + data.get('water_ml_delta', 0))
        log.calories = max(0, log.calories + data.get('calories_delta', 0))
        log.protein_g = max(0, log.protein_g + data.get('protein_g_delta', 0))
        log.carbs_g = max(0, log.carbs_g + data.get('carbs_g_delta', 0))
        log.fat_g = max(0, log.fat_g + data.get('fat_g_delta', 0))
        log.save()

        return Response(NutritionLogSerializer(log).data, status=status.HTTP_200_OK)


class NutritionHistoryView(APIView):
    """
    GET /api/nutrition/history/?days=7
    Returns past nutrition logs.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        days = int(request.query_params.get('days', 7))
        days = max(1, min(days, 30))
        today = timezone.localdate()
        start_date = today - timedelta(days=days - 1)

        logs = NutritionLog.objects.filter(
            user=request.user,
            date__gte=start_date,
            date__lte=today,
        ).order_by('date')

        log_map = {log.date.isoformat(): log for log in logs}
        result = []
        for i in range(days):
            current_day = start_date + timedelta(days=i)
            day_str = current_day.isoformat()
            if day_str in log_map:
                result.append(NutritionLogSerializer(log_map[day_str]).data)
            else:
                result.append({
                    'date': day_str,
                    'calories': 0,
                    'protein_g': 0,
                    'carbs_g': 0,
                    'fat_g': 0,
                    'water_ml': 0,
                    'calorie_target': 2200,
                    'water_target_ml': 3000,
                    'water_percent': 0,
                    'calorie_percent': 0,
                })

        return Response(result)
