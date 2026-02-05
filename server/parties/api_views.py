from rest_framework import viewsets, filters, status
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.decorators import action
from rest_framework.response import Response
from drf_yasg.utils import swagger_auto_schema
from drf_yasg import openapi
from .models import Party
from .serializers import PartySerializer, PartyListSerializer, PartyWriteSerializer, BulkPartySerializer
from transactions.serializers import TransactionSerializer


import logging
logger = logging.getLogger(__name__)


class PartyViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing parties (customers/suppliers).

    Supports CRUD operations, search by name/contact/email, and ordering.
    """
    serializer_class = PartySerializer
    filter_backends = (DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter)
    search_fields = ['name', 'contact_no', 'email']
    ordering_fields = ['name', 'balance', 'created_at']
    filterset_fields = ['name', 'contact_no', 'email']
    ordering = ['name']

    def get_queryset(self):
        # This runs every time a request hits the API.
        # It triggers TenantManager.get_queryset() WITH the active organization context.
        return Party.objects.all()

    def get_serializer_class(self):
        if self.action == 'list':
            return PartyListSerializer
        elif self.action in ['create', 'update', 'partial_update']:
            return PartyWriteSerializer
        return PartySerializer

    @swagger_auto_schema(
        request_body=PartyWriteSerializer,
        responses={201: PartySerializer}
    )
    def create(self, request, *args, **kwargs):
        logger.info(f"User {request.user.id} creating party")
        serializer = PartyWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        party = serializer.save()
        logger.info(f"Party created: {party.name} (ID: {party.id})")
        response_serializer = PartySerializer(party)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)

    @swagger_auto_schema(
        request_body=PartyWriteSerializer,
        responses={200: PartySerializer}
    )
    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        logger.info(f"User {request.user.id} updating party {instance.id}")
        serializer = PartyWriteSerializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        party = serializer.save()
        logger.info(f"Party updated: {party.name} (ID: {party.id})")
        response_serializer = PartySerializer(party)
        return Response(response_serializer.data)

    @swagger_auto_schema(
        request_body=PartyWriteSerializer,
        responses={200: PartySerializer}
    )
    def partial_update(self, request, *args, **kwargs):
        kwargs['partial'] = True
        return self.update(request, *args, **kwargs)

    @action(detail=True, methods=['get'])
    def transactions(self, request, pk=None):
        """Get all active transactions for this party"""
        party = self.get_object()
        transactions = party.transactions.filter(is_deleted=False).order_by('-transaction_date')
        serializer = TransactionSerializer(transactions, many=True, context={'request': request})
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def with_balance(self, request):
        """Get parties with non-zero balance"""
        parties = self.get_queryset().exclude(balance=0)
        serializer = self.get_serializer(parties, many=True)
        return Response(serializer.data)

    @swagger_auto_schema(
        request_body=BulkPartySerializer,
        responses={
            200: openapi.Response(
                description="Bulk operation results",
                schema=openapi.Schema(
                    type=openapi.TYPE_OBJECT,
                    properties={
                        'created': openapi.Schema(type=openapi.TYPE_INTEGER, description='Number of parties created'),
                        'updated': openapi.Schema(type=openapi.TYPE_INTEGER, description='Number of parties updated'),
                        'failed': openapi.Schema(type=openapi.TYPE_INTEGER, description='Number of parties that failed'),
                        'results': openapi.Schema(
                            type=openapi.TYPE_ARRAY,
                            items=openapi.Schema(type=openapi.TYPE_OBJECT),
                            description='Detailed results for each party'
                        )
                    }
                )
            )
        }
    )
    @action(detail=False, methods=['post'])
    def bulk(self, request):
        """
        Bulk create or update parties.

        Accepts a list of party objects. For each party:
        - If a party with the same name exists (case-insensitive), it will be updated
        - If not, a new party will be created

        Returns detailed results including counts and status for each party.
        """
        party_count = len(request.data.get('parties', [])) if isinstance(request.data, dict) else 0
        logger.info(f"User {request.user.id} initiating bulk party operation. Parties: {party_count}")
        serializer = BulkPartySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = serializer.save()
        logger.info(f"Bulk operation completed: Created {result.get('created')}, Updated {result.get('updated')}, Failed {result.get('failed')}")
        return Response(result, status=status.HTTP_200_OK)
