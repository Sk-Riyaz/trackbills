from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema, extend_schema_view, OpenApiParameter
from drf_spectacular.types import OpenApiTypes

from .models import Recipe, RecipeIngredient
from .serializers import (
    RecipeListSerializer,
    RecipeDetailSerializer,
    RecipeWriteSerializer
)


@extend_schema_view(
    list=extend_schema(
        summary="List all recipes",
        description="Retrieve a paginated list of all manufacturing recipes.",
        tags=['Manufacturing - Recipes']
    ),
    retrieve=extend_schema(
        summary="Get recipe details",
        description="Retrieve detailed information about a specific recipe including all ingredients.",
        tags=['Manufacturing - Recipes']
    ),
    create=extend_schema(
        summary="Create a new recipe",
        description="Create a new manufacturing recipe with ingredients.",
        tags=['Manufacturing - Recipes']
    ),
    update=extend_schema(
        summary="Update a recipe",
        description="Update an existing recipe and its ingredients.",
        tags=['Manufacturing - Recipes']
    ),
    partial_update=extend_schema(
        summary="Partially update a recipe",
        description="Update specific fields of an existing recipe.",
        tags=['Manufacturing - Recipes']
    ),
    destroy=extend_schema(
        summary="Delete a recipe",
        description="Delete a recipe and all its ingredient associations.",
        tags=['Manufacturing - Recipes']
    ),
)
class RecipeViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing manufacturing recipes.

    A recipe defines the set of raw materials needed to produce a unit of a finished product.
    """
    queryset = Recipe.objects.select_related(
        'finished_product').prefetch_related('ingredients__raw_material').all()
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['finished_product', 'is_active']
    search_fields = ['finished_product__name', 'finished_product__code', 'name']
    ordering_fields = ['finished_product__name', 'name', 'created_at']
    ordering = ['finished_product__name']

    def get_serializer_class(self):
        """Return appropriate serializer based on action"""
        if self.action == 'list':
            return RecipeListSerializer
        elif self.action in ['create', 'update', 'partial_update']:
            return RecipeWriteSerializer
        return RecipeDetailSerializer

    @extend_schema(
        summary="Get recipe by product",
        description="Retrieve the manufacturing recipe defined for a specific finished product.",
        parameters=[
            OpenApiParameter(
                name='product_id',
                type=OpenApiTypes.INT,
                location=OpenApiParameter.QUERY,
                required=True,
                description='ID of the finished product to get the recipe for'
            ),
        ],
        responses={
            200: RecipeDetailSerializer(),
            404: OpenApiTypes.OBJECT,
            400: OpenApiTypes.OBJECT,
        },
        tags=['Manufacturing - Recipes']
    )
    @action(detail=False, methods=['get'])
    def by_product(self, request):
        """
        Get the recipe for a specific finished product.
        """
        product_id = request.query_params.get('product_id')

        if not product_id:
            return Response(
                {'detail': 'product_id query parameter is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            product_id = int(product_id)
        except (ValueError, TypeError):
            return Response(
                {'detail': 'product_id must be a valid integer'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            recipe = self.queryset.get(finished_product_id=product_id)
            serializer = RecipeDetailSerializer(recipe)
            return Response(serializer.data)
        except Recipe.DoesNotExist:
            return Response(
                {'detail': 'No recipe found for this product'},
                status=status.HTTP_404_NOT_FOUND
            )
