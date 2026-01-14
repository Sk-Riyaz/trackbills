from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema, extend_schema_view, OpenApiParameter
from drf_spectacular.types import OpenApiTypes

from .models import Receipe
from .serializers import (
    ReceipeListSerializer,
    ReceipeDetailSerializer,
    ReceipeCreateUpdateSerializer
)
# from .models import BillOfMaterials, ProductionOrder, StockLedger
# from .serializers import (
#     BOMSerializer, BOMListSerializer,
#     ProductionOrderSerializer, ProductionOrderListSerializer,
#     StockLedgerSerializer
# )


@extend_schema_view(
    list=extend_schema(
        summary="List all recipes",
        description="Retrieve a paginated list of all manufacturing recipes. Supports filtering by finished product or raw material, and searching across item names and codes.",
        tags=['Manufacturing - Recipes']
    ),
    retrieve=extend_schema(
        summary="Get recipe details",
        description="Retrieve detailed information about a specific recipe including full item details.",
        tags=['Manufacturing - Recipes']
    ),
    create=extend_schema(
        summary="Create a new recipe",
        description="Create a new manufacturing recipe. The combination of finished product and raw material must be unique.",
        tags=['Manufacturing - Recipes']
    ),
    update=extend_schema(
        summary="Update a recipe",
        description="Update all fields of an existing recipe.",
        tags=['Manufacturing - Recipes']
    ),
    partial_update=extend_schema(
        summary="Partially update a recipe",
        description="Update specific fields of an existing recipe.",
        tags=['Manufacturing - Recipes']
    ),
    destroy=extend_schema(
        summary="Delete a recipe",
        description="Delete a recipe. This action cannot be undone.",
        tags=['Manufacturing - Recipes']
    ),
)
class ReceipeViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing manufacturing recipes.
    
    A recipe defines the raw materials needed to produce one unit of a finished product.
    Each recipe entry specifies one raw material and the quantity needed.
    """
    queryset = Receipe.objects.select_related('finished_product', 'raw_material').all()
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['finished_product', 'raw_material']
    search_fields = ['finished_product__name', 'finished_product__code', 
                     'raw_material__name', 'raw_material__code']
    ordering_fields = ['finished_product__name', 'raw_material__name', 'quantity_needed']
    ordering = ['finished_product__name', 'raw_material__name']
    
    def get_serializer_class(self):
        """Return appropriate serializer based on action"""
        if self.action == 'list':
            return ReceipeListSerializer
        elif self.action in ['create', 'update', 'partial_update']:
            return ReceipeCreateUpdateSerializer
        return ReceipeDetailSerializer
    
    @extend_schema(
        summary="Get recipe ingredients by product",
        description="Retrieve all recipe ingredients (raw materials) needed to manufacture a specific finished product.",
        parameters=[
            OpenApiParameter(
                name='product_id',
                type=OpenApiTypes.INT,
                location=OpenApiParameter.QUERY,
                required=True,
                description='ID of the finished product to get recipe ingredients for'
            ),
        ],
        responses={
            200: ReceipeListSerializer(many=True),
            400: OpenApiTypes.OBJECT,
        },
        tags=['Manufacturing - Recipes']
    )
    @action(detail=False, methods=['get'])
    def by_product(self, request):
        """
        Get all recipe ingredients for a specific finished product.
        
        Query Parameters:
            product_id (int): The ID of the finished product
            
        Returns:
            List of recipe ingredients needed for the specified product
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
        
        recipes = self.queryset.filter(finished_product_id=product_id)
        serializer = ReceipeListSerializer(recipes, many=True)
        
        return Response({
            'product_id': product_id,
            'ingredient_count': recipes.count(),
            'ingredients': serializer.data
        })


# class BOMViewSet(viewsets.ModelViewSet):
#     """
#     ViewSet for managing Bills of Materials.
#     """
#     queryset = BillOfMaterials.objects.all()
#     serializer_class = BOMSerializer
#     filter_backends = [filters.SearchFilter]
#     search_fields = ['finished_product__name', 'description']
#     filterset_fields = ['is_active']
    
#     def get_serializer_class(self):
#         if self.action == 'list':
#             return BOMListSerializer
#         return BOMSerializer
    
#     @action(detail=True, methods=['get'])
#     def cost_breakdown(self, request, pk=None):
#         """Get detailed cost breakdown for different quantities"""
#         bom = self.get_object()
        
#         quantities = [1, 10, 50, 100]
#         breakdown = []
        
#         for qty in quantities:
#             total_cost = bom.calculate_cost(qty)
#             breakdown.append({
#                 'quantity': qty,
#                 'total_cost': float(total_cost),
#                 'cost_per_unit': float(total_cost / qty)
#             })
        
#         return Response(breakdown)


# class ProductionOrderViewSet(viewsets.ModelViewSet):
#     """
#     ViewSet for managing production orders.
#     """
#     queryset = ProductionOrder.objects.all()
#     serializer_class = ProductionOrderSerializer
#     filter_backends = [filters.SearchFilter, filters.OrderingFilter]
#     search_fields = ['order_number', 'finished_product__name']
#     ordering_fields = ['production_date', 'created_at']
#     ordering = ['-production_date']
#     filterset_fields = ['status', 'finished_product']
    
#     def get_serializer_class(self):
#         if self.action == 'list':
#             return ProductionOrderListSerializer
#         return ProductionOrderSerializer
    
#     @action(detail=True, methods=['post'])
#     def process(self, request, pk=None):
#         """Process/execute a production order"""
#         from .services import process_production_order
        
#         order = self.get_object()
#         success, message, cost = process_production_order(order)
        
#         if success:
#             return Response({
#                 'success': True,
#                 'message': message,
#                 'total_cost': float(cost) if cost else None,
#                 'order': ProductionOrderSerializer(order).data
#             })
#         else:
#             return Response({
#                 'success': False,
#                 'message': message
#             }, status=status.HTTP_400_BAD_REQUEST)
    
#     @action(detail=True, methods=['get'])
#     def validate_stock(self, request, pk=None):
#         """Check if sufficient stock is available for production"""
#         from .services import validate_stock_availability
        
#         order = self.get_object()
        
#         try:
#             bom = order.finished_product.bom
#         except:
#             return Response({
#                 'valid': False,
#                 'message': 'No BOM defined for this product'
#             }, status=status.HTTP_400_BAD_REQUEST)
        
#         insufficient = validate_stock_availability(bom, order.quantity_to_produce)
        
#         if insufficient:
#             return Response({
#                 'valid': False,
#                 'message': 'Insufficient stock',
#                 'shortages': insufficient
#             })
        
#         return Response({
#             'valid': True,
#             'message': 'Sufficient stock available'
#         })


# class StockLedgerViewSet(viewsets.ReadOnlyModelViewSet):
#     """
#     Read-only ViewSet for stock ledger (audit trail).
#     """
#     queryset = StockLedger.objects.all()
#     serializer_class = StockLedgerSerializer
#     filter_backends = [filters.OrderingFilter]
#     ordering_fields = ['date']
#     ordering = ['-date']
#     filterset_fields = ['item', 'transaction_type', 'production_order']
    
#     @action(detail=False, methods=['get'])
#     def by_item(self, request):
#         """Get stock movements grouped by item"""
#         item_id = request.query_params.get('item_id')
        
#         if not item_id:
#             return Response({'detail': 'item_id parameter required'}, status=status.HTTP_400_BAD_REQUEST)
        
#         ledger_entries = self.queryset.filter(item_id=item_id)
#         serializer = self.get_serializer(ledger_entries, many=True)
#         return Response(serializer.data)
