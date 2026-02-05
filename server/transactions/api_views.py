from drf_yasg.utils import swagger_auto_schema
from drf_yasg import openapi
from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from .models import Transaction
from .serializers import TransactionSerializer, TransactionListSerializer, TransactionCreateSerializer
from manufacturing.models import StockLedger
from manufacturing.serializers import StockLedgerSerializer
from .services import TransactionService
import logging

logger = logging.getLogger(__name__)


class TransactionViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing transactions (purchases/sales).

    Supports CRUD operations, search, filtering by type and party.
    """
    queryset = Transaction.objects.filter(is_deleted=False).prefetch_related('items__item')
    serializer_class = TransactionSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter, DjangoFilterBackend]
    search_fields = ['transaction_number', 'party__name', 'items__item__name']
    ordering_fields = ['transaction_date', 'total_amount', 'created_at']
    ordering = ['-transaction_date']
    filterset_fields = ['transaction_type', 'party', 'items__item']

    def get_serializer_class(self):
        if self.action == 'list':
            return TransactionListSerializer
        elif self.action in ['create', 'update', 'partial_update']:
            return TransactionCreateSerializer
        return TransactionSerializer

    @swagger_auto_schema(
        responses={200: TransactionListSerializer(many=True)}
    )
    def list(self, request, *args, **kwargs):
        """List transactions with summary information"""
        return super().list(request, *args, **kwargs)

    @swagger_auto_schema(
        request_body=TransactionCreateSerializer,
        responses={201: TransactionSerializer},
        operation_description="""
        Create a new transaction (Purchase or Sale).

        Field mappings:
        - **party**: ID of the customer/supplier
        - **transaction_type**: 'SALE' or 'PURCHASE'
        - **items**: List of products in the transaction
            - **item**: ID of the Item
            - **batch_number**: (Optional) String for single batch (e.g., 'B001')
            - **batch_details**: (Optional) List of {batch: id, quantity: qty} for multi-batch splits
        """,
        example={
            "party": 1,
            "transaction_type": "SALE",
            "transaction_date": "2026-01-16T21:00:00Z",
            "items": [
                {
                    "item": 1,
                    "quantity": 10,
                    "txn_item_price": 150.0,
                    "txn_item_discount": 5.0,
                    "batch_details": [
                        {"batch": 10, "quantity": 4},
                        {"batch": 11, "quantity": 6}
                    ]
                }
            ],
            "paid_amount": 1450.0
        }
    )
    def create(self, request, *args, **kwargs):
        """Create a new transaction with line items"""
        logger.info(f"User {request.user.id} initiating transaction creation")
        return super().create(request, *args, **kwargs)

    @swagger_auto_schema(
        responses={
            200: openapi.Response(
                description="Transaction soft deleted successfully",
                schema=openapi.Schema(
                    type=openapi.TYPE_OBJECT,
                    properties={
                        'detail': openapi.Schema(type=openapi.TYPE_STRING, example='Transaction soft deleted successfully')
                    }
                )
            ),
            400: openapi.Response(
                description="Transaction already deleted",
                schema=openapi.Schema(
                    type=openapi.TYPE_OBJECT,
                    properties={
                        'detail': openapi.Schema(type=openapi.TYPE_STRING, example='Transaction is already deleted')
                    }
                )
            )
        }
    )
    def perform_destroy(self, instance):
        """Override standard delete to use soft delete logic"""
        TransactionService.soft_delete_transaction(instance)

    @action(detail=True, methods=['post'])
    def soft_delete(self, request, pk=None):
        """Soft delete a transaction (reverses stock changes)"""
        logger.info(f"User {request.user.id} requested soft delete for transaction {pk}")
        transaction = self.get_object()

        if transaction.is_deleted:
            return Response(
                {'detail': 'Transaction is already deleted'},
                status=status.HTTP_400_BAD_REQUEST
            )

        TransactionService.soft_delete_transaction(transaction)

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

    @swagger_auto_schema(
        manual_parameters=[
            openapi.Parameter(
                'item_id', openapi.IN_QUERY, description="ID of the item to filter stock ledger events",
                type=openapi.TYPE_INTEGER, required=True
            )
        ],
        responses={200: StockLedgerSerializer(many=True)}
    )
    @action(detail=False, methods=['get'])
    def stock_ledger_events(self, request):
        item_id = request.query_params.get('item_id')
        logger.debug(f"Fetching stock ledger events for item_id={item_id}")
        if not item_id:
            return Response({'detail': 'item_id query parameter is required'}, status=status.HTTP_400_BAD_REQUEST)

        queryset = StockLedger.objects.filter(item_id=item_id).order_by('-date')
        serializer = StockLedgerSerializer(queryset, many=True)
        return Response(serializer.data)

