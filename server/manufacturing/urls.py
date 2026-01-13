from django.urls import path
from . import views

urlpatterns = [
    # BOM URLs
    # path('bom/', views.BOMListView.as_view(), name='bom_list'),
    # path('bom/add/', views.BOMCreateView.as_view(), name='bom_add'),
    # path('bom/<int:pk>/', views.BOMDetailView.as_view(), name='bom_detail'),
    # path('bom/<int:pk>/edit/', views.BOMUpdateView.as_view(), name='bom_edit'),
    
    # Production Order URLs
    # path('production/', views.ProductionOrderListView.as_view(), name='production_order_list'),
    # path('production/add/', views.ProductionOrderCreateView.as_view(), name='production_order_add'),
    # path('production/<int:pk>/', views.ProductionOrderDetailView.as_view(), name='production_order_detail'),
    # path('production/<int:pk>/process/', views.ProductionOrderProcessView.as_view(), name='production_order_process'),
    
    # Recipe URLs
    path('recipe/', views.ReceipeListView.as_view(), name='recipe_list'),
    path('recipe/add/', views.ReceipeCreateView.as_view(), name='recipe_add'),

    path('manufacture/', views.ManufactureItemView.as_view(), name='manufacture_item'),

]
