from django.urls import path
from .views import (
    TodayNutritionView,
    DayNutritionView,
    FoodSearchView,
    CustomFoodCreateView,
    FoodLogEntryCreateView,
    FoodLogEntryDetailView,
    WaterIntakeView,
    QuickLogView,
    NutritionHistoryView,
)

urlpatterns = [
    path('today/', TodayNutritionView.as_view(), name='nutrition-today'),
    path('day/', DayNutritionView.as_view(), name='nutrition-day'),
    path('foods/search/', FoodSearchView.as_view(), name='food-search'),
    path('foods/custom/', CustomFoodCreateView.as_view(), name='custom-food-create'),
    path('entries/', FoodLogEntryCreateView.as_view(), name='food-entry-create'),
    path('entries/<int:pk>/', FoodLogEntryDetailView.as_view(), name='food-entry-detail'),
    path('water/', WaterIntakeView.as_view(), name='nutrition-water'),
    path('quick-add/', QuickLogView.as_view(), name='nutrition-quick-add'),
    path('history/', NutritionHistoryView.as_view(), name='nutrition-history'),
]
