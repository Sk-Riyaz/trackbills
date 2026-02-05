from typing import List, Dict

from django.db import transaction
from rest_framework import serializers
from trackbills.serializers import BaseModelSerializer
from .models import Transaction, TransactionItem
from .services import TransactionService
from items.models import Batch, ItemBatch


class BatchSplitSerializer(serializers.Serializer):
    """Schema for individual batch split in a transaction item"""
    batch = serializers.IntegerField(help_text="ID of the batch")
    quantity = serializers.DecimalField(
        max_digits=10, decimal_places=2, help_text="Quantity from this batch")


class TransactionItemSerializer(BaseModelSerializer):
    """Serializer for transaction line items"""
    item_name = serializers.CharField(source='item.name', read_only=True)
    batch_number = serializers.CharField(
        required=False, allow_null=True, help_text="Search/Create batch by number")
    batch_details = BatchSplitSerializer(
        many=True,
        required=False,
        write_only=True,
        help_text="Provide list of batch IDs and quantities for splitting"
    )

    class Meta:
        model = TransactionItem
        fields = '__all__'
        read_only_fields = ['transaction', 'amount']

    def to_representation(self, instance):
        ret = super().to_representation(instance)
        if instance.batch:
            ret['batch_number'] = instance.batch.batch_number
        return ret


class TransactionListSerializer(BaseModelSerializer):
    """Lightweight serializer for list views"""
    party_name = serializers.CharField(source='party.name', read_only=True)
    item_count = serializers.SerializerMethodField()

    class Meta:
        model = Transaction
        fields = ['id', 'transaction_number', 'party', 'party_name', 'transaction_type',
                  'transaction_date', 'total_amount', 'paid_amount', 'item_count']

    def get_item_count(self, obj):
        return obj.items.count()


class TransactionSerializer(BaseModelSerializer):
    """Detailed serializer with nested items"""
    items = TransactionItemSerializer(many=True, read_only=True)
    party_name = serializers.CharField(source='party.name', read_only=True)
    party_gstin = serializers.CharField(source='party.gstin', read_only=True)
    type_display = serializers.CharField(source='get_transaction_type_display', read_only=True)

    class Meta:
        model = Transaction
        fields = '__all__'
        read_only_fields = ['transaction_number', 'total_amount',
                            'is_deleted', 'deleted_at', 'created_at', 'updated_at']


class TransactionCreateSerializer(BaseModelSerializer):
    """Serializer for creating transactions with items"""
    items = TransactionItemSerializer(many=True)
    balance_amount = serializers.SerializerMethodField()

    class Meta:
        model = Transaction
        fields = ['party', 'transaction_type', 'transaction_date', 'notes',
                  'shipping_charges', 'txn_discount', 'paid_amount', 'items', 'balance_amount']

    def get_balance_amount(self, obj):
        return obj.total_amount - obj.paid_amount

    def create(self, validated_data):
        items_data = validated_data.pop('items')

        # Validate at least one item
        if not items_data:
            raise serializers.ValidationError("Transaction must have at least one item")

        with transaction.atomic():
            # Use service layer to create transaction with stock updates
            txn = TransactionService.create_transaction(
                party=validated_data['party'],
                transaction_type=validated_data['transaction_type'],
                items_data=items_data,
                transaction_date=validated_data.get('transaction_date'),
                notes=validated_data.get('notes', ''),
                shipping_charges=validated_data.get('shipping_charges', 0),
                txn_discount=validated_data.get('txn_discount', 0),
                paid_amount=validated_data.get('paid_amount', 0),
            )

        return txn

    def update(self, instance: Transaction, validated_data):
        items_data = validated_data.pop('items', None)

        old_due = instance.total_amount - instance.paid_amount

        with transaction.atomic():
            # Update transaction header
            for attr, value in validated_data.items():
                setattr(instance, attr, value)
            instance.save()

            if items_data:
                # Use service layer to update items with proper stock management
                TransactionService.update_transaction_items(instance, items_data)
            else:
                # If items aren't updated, calculate total here to capture changes in discount/shipping
                # and update party balance manually
                instance.calculate_total()

            new_total_amount = instance.total_amount
            new_due = new_total_amount - validated_data['paid_amount']
            due = new_due - old_due
            if due != 0:
                TransactionService._update_party_balance(
                    instance.party, due, instance.transaction_type)

        return instance
