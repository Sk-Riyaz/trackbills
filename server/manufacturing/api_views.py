from drf_yasg.utils import swagger_auto_schema
from rest_framework import viewsets, filters, status, generics
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema, extend_schema_view, OpenApiParameter
from drf_spectacular.types import OpenApiTypes
from rest_framework import mixins
from .services import manufacture_item, delete_production_order

from django.core.exceptions import ValidationError
import logging

logger = logging.getLogger(__name__)

from .models import Recipe, RecipeIngredient, ProductionOrder
from .serializers import (
    RecipeListSerializer,
    RecipeDetailSerializer,
    RecipeWriteSerializer, ManufacturingSerializer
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


class ManufacturingView(generics.CreateAPIView):

    serializer_class = ManufacturingSerializer

    @swagger_auto_schema(
        request_body=ManufacturingSerializer(),
        responses={201: ManufacturingSerializer},
    )
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        finished_product_id = serializer.validated_data['finished_product_id']
        quantity = serializer.validated_data['quantity']
        production_date = serializer.validated_data.get('production_date')

        try:
            result, message = manufacture_item(finished_product_id=finished_product_id, qty_to_make=quantity, production_date=production_date)
            if not result:
                return Response({'detail': message}, status=status.HTTP_400_BAD_REQUEST)
            return Response({'detail': 'Item manufactured successfully', 'production_order_id': result.id}, status=status.HTTP_201_CREATED)
        except ValidationError as e:
            return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.exception("An unexpected error occurred during manufacturing API call.")
            return Response({'detail': 'An unexpected error occurred: ' + str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ProductionOrderDeleteView(generics.DestroyAPIView):
    """
    API endpoint to delete a production order and reverse all stock changes.
    """

    @swagger_auto_schema(
        operation_description="Delete a production order and reverse all associated stock changes",
        responses={
            200: 'Production order deleted successfully',
            404: 'Production order not found',
            400: 'Bad request',
        },
    )
    def delete(self, request, *args, **kwargs):
        production_order_id = kwargs.get('pk')

        if not production_order_id:
            return Response({'detail': 'Production order ID is required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            success, message = delete_production_order(production_order_id)
            if success:
                return Response({'detail': message}, status=status.HTTP_200_OK)
            else:
                return Response({'detail': message}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.exception(f"Error deleting production order {production_order_id}")
            return Response({'detail': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
