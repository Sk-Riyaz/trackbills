from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from .models import Transaction, TransactionItem
from .serializers import TransactionSerializer, TransactionListSerializer, TransactionCreateSerializer


class TransactionViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing transactions (purchases/sales).
    
    Supports CRUD operations, search, filtering by type and party.
    """
    queryset = Transaction.objects.filter(is_deleted=False)
    serializer_class = TransactionSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['transaction_number', 'party__name']
    ordering_fields = ['transaction_date', 'total_amount', 'created_at']
    ordering = ['-transaction_date']
    filterset_fields = ['transaction_type', 'party']
    
    def get_serializer_class(self):
        if self.action == 'list':
            return TransactionListSerializer
        elif self.action == 'create':
            return TransactionCreateSerializer
        return TransactionSerializer
    
    @action(detail=True, methods=['post'])
    def soft_delete(self, request, pk=None):
        """Soft delete a transaction (reverses stock changes)"""
        transaction = self.get_object()
        
        if transaction.is_deleted:
            return Response(
                {'detail': 'Transaction is already deleted'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        transaction.is_deleted = True
        transaction.deleted_at = timezone.now()
        transaction.save()
        
        return Response({'detail': 'Transaction soft deleted successfully'})
    
    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Get transaction statistics"""
        from django.db.models import Sum, Count
        
        stats = {
            'total_transactions': self.queryset.count(),
            'total_sales': self.queryset.filter(transaction_type='SALE').aggregate(
                total=Sum('total_amount'), count=Count('id')
            ),
            'total_purchases': self.queryset.filter(transaction_type='PURCHASE').aggregate(
                total=Sum('total_amount'), count=Count('id')
            ),
        }
        
        return Response(stats)
