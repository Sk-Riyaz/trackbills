"""
URL configuration for trackbills project.
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from . import views
from rest_framework import permissions
from drf_yasg.views import get_schema_view
from drf_yasg import openapi

schema_view = get_schema_view(
    openapi.Info(
        title="TrackBills API",
        default_version='v1',
        description="Complete API documentation for TrackBills - Inventory, Transactions & Manufacturing Management System",
        contact=openapi.Contact(email="info@trackbills.com"),
        license=openapi.License(name="BSD License"),
    ),
    public=True,
    permission_classes=(permissions.AllowAny,),
)

urlpatterns = [
    path('admin/', admin.site.urls),
    path('', views.dashboard, name='dashboard'),
    path('parties/', include('parties.urls')),
    path('items/', include('items.urls')),
    path('transactions/', include('transactions.urls')),
    path('manufacturing/', include('manufacturing.urls')),
    
    # REST API
    path('api/v1/', include('trackbills.api_urls')),
    
    # API Documentation
    path('api/docs/', schema_view.with_ui('swagger', cache_timeout=0), name='schema-swagger-ui'),
    path('api/redoc/', schema_view.with_ui('redoc', cache_timeout=0), name='schema-redoc'),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_URL)

