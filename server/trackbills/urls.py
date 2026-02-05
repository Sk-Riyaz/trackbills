"""
URL configuration for trackbills project.
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework import permissions
from drf_yasg.views import get_schema_view  # type: ignore
from drf_yasg import openapi
from .health_check import health_check

schema_view = get_schema_view(
    openapi.Info(
        title="TrackBills API",
        default_version='v1',
        description="Complete API documentation for TrackBills - Inventory, Transactions & Manufacturing Management System",
        contact=openapi.Contact(email="info@trackbills.com"),
        license=openapi.License(name="BSD License"),
    ),
    public=True,
    permission_classes=[permissions.AllowAny],
    # permission_classes=(permissions.AllowAny if settings.DEBUG else permissions.IsAdminUser,),
)

urlpatterns = [
    path('admin/', admin.site.urls),

    # REST API
    path('api/v1/', include('trackbills.api_urls')),
    path('api-auth/', include('rest_framework.urls')),

    # DRF Session Login
    path('healthz/', health_check, name='health_check'),

    # API Documentation (Admin only)
    path('api/swagger/', schema_view.with_ui('swagger', cache_timeout=0), name='schema-swagger-ui'),
    path('api/redoc/', schema_view.with_ui('redoc', cache_timeout=0), name='schema-redoc'),
]

# Serve media files in development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
