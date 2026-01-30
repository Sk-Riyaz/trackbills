from django.urls import path, include
from rest_framework.routers import DefaultRouter

# Import viewsets
from parties.api_views import PartyViewSet
from items.api_views import ItemViewSet, BatchViewSet, CategoryViewSet, UnitViewSet
from transactions.api_views import TransactionViewSet
from manufacturing.api_views import RecipeViewSet, ManufacturingView, ProductionOrderDeleteView
from reports.api_views import ReportViewSet
from organizations.api_views import OrganizationViewSet
from .auth_views import GoogleLogin

# Create router and register viewsets
router = DefaultRouter()
router.register(r'parties', PartyViewSet, basename='party')
router.register(r'items', ItemViewSet, basename='item')
router.register(r'categories', CategoryViewSet, basename='categories')
router.register(r'units', UnitViewSet, basename='units')
router.register(r'batches', BatchViewSet, basename='batch')
router.register(r'transactions', TransactionViewSet, basename='transaction')
router.register(r'recipes', RecipeViewSet, basename='recipe')
router.register(r'reports', ReportViewSet, basename='report')
router.register(r'organizations', OrganizationViewSet, basename='organization')

urlpatterns = [
    path('', include(router.urls)),
    path(r'manufacture/', ManufacturingView.as_view(), name='manufacture'),
    path(r'production-orders/<int:pk>/', ProductionOrderDeleteView.as_view(), name='production-order-delete'),
    
    # Auth URLs
    path('auth/', include('dj_rest_auth.urls')),
    path('auth/registration/', include('dj_rest_auth.registration.urls')),
    path('auth/google/', GoogleLogin.as_view(), name='google_login'),
]
