from rest_framework import viewsets, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Party
from .serializers import PartySerializer, PartyListSerializer


class PartyViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing parties (customers/suppliers).
    
    Supports CRUD operations, search by name/contact/email, and ordering.
    """
    queryset = Party.objects.all()
    serializer_class = PartySerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'contact_no', 'email']
    ordering_fields = ['name', 'balance', 'created_at']
    ordering = ['name']
    
    def get_serializer_class(self):
        if self.action == 'list':
            return PartyListSerializer
        return PartySerializer
    
    @action(detail=True, methods=['get'])
    def transactions(self, request, pk=None):
        """Get all active transactions for this party"""
        party = self.get_object()
        from transactions.serializers import TransactionSerializer
        transactions = party.transactions.filter(is_deleted=False).order_by('-transaction_date')
        serializer = TransactionSerializer(transactions, many=True, context={'request': request})
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def with_balance(self, request):
        """Get parties with non-zero balance"""
        parties = self.queryset.exclude(balance=0)
        serializer = self.get_serializer(parties, many=True)
        return Response(serializer.data)
