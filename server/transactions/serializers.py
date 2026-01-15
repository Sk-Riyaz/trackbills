from rest_framework import serializers
from trackbills.serializers import BaseModelSerializer
from .models import Transaction, TransactionItem


class TransactionItemSerializer(BaseModelSerializer):
    """Serializer for transaction line items"""
    item_name = serializers.CharField(source='item.name', read_only=True)
    batch_number = serializers.CharField(source='batch.batch_number', read_only=True, allow_null=True)
    
    class Meta:
        model = TransactionItem
        fields = '__all__'
        read_only_fields = ['transaction']


class TransactionListSerializer(BaseModelSerializer):
    """Lightweight serializer for list views"""
    party_name = serializers.CharField(source='party.name', read_only=True)
    item_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Transaction
        fields = ['id', 'transaction_number', 'party', 'party_name', 'transaction_type', 
                  'transaction_date', 'total_amount', 'item_count']
    
    def get_item_count(self, obj):
        return obj.items.count()


class TransactionSerializer(BaseModelSerializer):
    """Detailed serializer with nested items"""
    items = TransactionItemSerializer(many=True, read_only=True)
    party_name = serializers.CharField(source='party.name', read_only=True)
    type_display = serializers.CharField(source='get_transaction_type_display', read_only=True)
    
    class Meta:
        model = Transaction
        fields = '__all__'
        read_only_fields = ['transaction_number', 'total_amount', 'is_deleted', 'deleted_at', 'created_at', 'updated_at']


class TransactionCreateSerializer(BaseModelSerializer):
    """Serializer for creating transactions with items"""
    items = TransactionItemSerializer(many=True)
    
    class Meta:
        model = Transaction
        fields = ['party', 'transaction_type', 'transaction_date', 'notes', 'items']
    
    def create(self, validated_data):
        items_data = validated_data.pop('items')
        
        # Validate at least one item
        if not items_data:
            raise serializers.ValidationError("Transaction must have at least one item")
        
        transaction = Transaction.objects.create(**validated_data)
        
        for item_data in items_data:
            TransactionItem.objects.create(transaction=transaction, **item_data)
        
        transaction.calculate_total()
        return transaction
