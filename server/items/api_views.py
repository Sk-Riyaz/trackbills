from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import F
from drf_yasg.utils import swagger_auto_schema
from drf_yasg import openapi
from .models import Item, Batch, Category, Unit
from .serializers import (
    ItemSerializer, ItemListSerializer, ItemWriteSerializer,
    BatchSerializer, BulkItemSerializer, CategorySerializer, UnitSerializer
)


import logging
logger = logging.getLogger(__name__)


class CategoryViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing inventory categories.
    """
    serializer_class = CategorySerializer

    def get_queryset(self):
        return Category.objects.all()


class UnitViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing inventory units.
    """
    serializer_class = UnitSerializer

    def get_queryset(self):
        return Unit.objects.all()


class ItemViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing inventory items.

    Supports CRUD operations, search by name/code, and ordering.
    """

    serializer_class = ItemSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'code']
    ordering_fields = ['name', 'current_stock', 'created_at']
    ordering = ['name']

    def get_queryset(self):
        return Item.objects.all()

    def get_serializer_class(self):
        if self.action == 'list':
            return ItemListSerializer
        elif self.action in ['create', 'update', 'partial_update']:
            return ItemWriteSerializer
        return ItemSerializer

    @swagger_auto_schema(
        request_body=ItemWriteSerializer,
        responses={201: ItemSerializer}
    )
    def create(self, request, *args, **kwargs):
        logger.info(f"User {request.user.id} creating item")
        serializer = ItemWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        item = serializer.save()
        logger.info(f"Item created: {item.name} (ID: {item.id})")
        response_serializer = ItemSerializer(item)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)

    @swagger_auto_schema(
        request_body=ItemWriteSerializer,
        responses={200: ItemSerializer}
    )
    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        logger.info(f"User {request.user.id} updating item {instance.id}")
        serializer = ItemWriteSerializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        item = serializer.save()
        logger.info(f"Item updated: {item.name} (ID: {item.id})")
        response_serializer = ItemSerializer(item)
        return Response(response_serializer.data)

    @swagger_auto_schema(
        request_body=ItemWriteSerializer,
        responses={200: ItemSerializer}
    )
    def partial_update(self, request, *args, **kwargs):
        kwargs['partial'] = True
        return self.update(request, *args, **kwargs)

    @action(detail=False, methods=['get'])
    def low_stock(self, request):
        """Get items with stock below low stock alert level"""
        items = Item.objects.filter(current_stock__lte=F('min_stock_qty'))
        serializer = self.get_serializer(items, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def batches(self, request, pk=None):
        """Get all batches for this item with stock information"""
        from .serializers import ItemBatchSerializer
        item = self.get_object()
        item_batches = item.item_batches.all().select_related('batch').order_by('-batch__created_at')
        serializer = ItemBatchSerializer(item_batches, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def bom(self, request, pk=None):
        """Get Bill of Materials for this item if it exists"""
        item = self.get_object()
        if hasattr(item, 'bom'):
            from manufacturing.serializers import BOMSerializer
            serializer = BOMSerializer(item.bom)
            return Response(serializer.data)
        return Response({'detail': 'No BOM defined for this item'}, status=404)

    @swagger_auto_schema(
        request_body=BulkItemSerializer,
        responses={
            200: openapi.Response(
                description="Bulk operation results",
                schema=openapi.Schema(
                    type=openapi.TYPE_OBJECT,
                    properties={
                        'created': openapi.Schema(type=openapi.TYPE_INTEGER, description='Number of items created'),
                        'updated': openapi.Schema(type=openapi.TYPE_INTEGER, description='Number of items updated'),
                        'failed': openapi.Schema(type=openapi.TYPE_INTEGER, description='Number of items that failed'),
                        'results': openapi.Schema(
                            type=openapi.TYPE_ARRAY,
                            items=openapi.Schema(type=openapi.TYPE_OBJECT),
                            description='Detailed results for each item'
                        )
                    }
                )
            )
        }
    )
    @action(detail=False, methods=['post'])
    def bulk(self, request):
        """
        Bulk create or update items.

        Accepts a list of item objects. For each item:
        - If an item with the same name exists (case-insensitive), it will be updated
        - If not, a new item will be created

        Returns detailed results including counts and status for each item.
        """
        item_count = len(request.data.get('items', [])) if isinstance(request.data, dict) else 0
        logger.info(f"User {request.user.id} initiating bulk item operation. Items: {item_count}")
        serializer = BulkItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = serializer.save()
        logger.info(f"Bulk operation completed: Created {result.get('created')}, Updated {result.get('updated')}, Failed {result.get('failed')}")
        return Response(result, status=status.HTTP_200_OK)


class BatchViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing item batches.
    """
    serializer_class = BatchSerializer
    filter_backends = [filters.OrderingFilter]
    ordering_fields = ['expiry_date', 'manufacturing_date', 'created_at']
    ordering = ['-created_at']
    filterset_fields = ['items']

    def get_queryset(self):
        return Batch.objects.all()

    @action(detail=False, methods=['get'])
    def expired(self, request):
        """Get all expired batches"""
        from datetime import date
        batches = Batch.objects.filter(expiry_date__lt=date.today())
        serializer = self.get_serializer(batches, many=True)
        return Response(serializer.data)
