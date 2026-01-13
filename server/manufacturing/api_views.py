from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
# from .models import BillOfMaterials, ProductionOrder, StockLedger
# from .serializers import (
#     BOMSerializer, BOMListSerializer,
#     ProductionOrderSerializer, ProductionOrderListSerializer,
#     StockLedgerSerializer
# )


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
