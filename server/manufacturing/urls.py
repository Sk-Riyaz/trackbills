from django.urls import path
from . import views

urlpatterns = [
    # Recipe URLs
    path('recipe/', views.RecipeListView.as_view(), name='recipe_list'),
    path('recipe/add/', views.RecipeCreateView.as_view(), name='recipe_add'),
    path('recipe/<int:pk>/', views.RecipeDetailView.as_view(), name='recipe_detail'),
    path('recipe/<int:pk>/edit/', views.RecipeUpdateView.as_view(), name='recipe_edit'),

    path('manufacture/', views.ManufactureItemView.as_view(), name='manufacture_item'),
]
