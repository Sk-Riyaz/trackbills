from rest_framework import viewsets, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import F
from .models import Item, Batch
from .serializers import ItemSerializer, ItemListSerializer, BatchSerializer


class ItemViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing inventory items.
    
    Supports CRUD operations, search by name/code, and ordering.
    """
    queryset = Item.objects.all()
    serializer_class = ItemSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'code']
    ordering_fields = ['name', 'current_stock', 'created_at']
    ordering = ['name']
    
    def get_serializer_class(self):
        if self.action == 'list':
            return ItemListSerializer
        return ItemSerializer
    
    @action(detail=False, methods=['get'])
    def low_stock(self, request):
        """Get items with stock below low stock alert level"""
        items = Item.objects.filter(current_stock__lte=F('low_stock_alert'))
        serializer = self.get_serializer(items, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def batches(self, request, pk=None):
        """Get all batches for this item"""
        item = self.get_object()
        batches = item.batches.all().order_by('-expiry_date')
        serializer = BatchSerializer(batches, many=True)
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


class BatchViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing item batches.
    """
    queryset = Batch.objects.all()
    serializer_class = BatchSerializer
    filter_backends = [filters.OrderingFilter]
    ordering_fields = ['expiry_date', 'manufacturing_date', 'created_at']
    ordering = ['-created_at']
    filterset_fields = ['item']
    
    @action(detail=False, methods=['get'])
    def expired(self, request):
        """Get all expired batches"""
        from datetime import date
        batches = Batch.objects.filter(expiry_date__lt=date.today())
        serializer = self.get_serializer(batches, many=True)
        return Response(serializer.data)
