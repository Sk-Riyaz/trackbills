from rest_framework import serializers
from .models import Item, Batch


class BatchSerializer(serializers.ModelSerializer):
    """Serializer for Item Batches"""
    is_expired = serializers.BooleanField(read_only=True)
    item_name = serializers.CharField(source='item.name', read_only=True)
    
    class Meta:
        model = Batch
        fields = '__all__'
        read_only_fields = ['created_at', 'updated_at']


class ItemListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for list views"""
    is_low_stock = serializers.BooleanField(read_only=True)
    
    class Meta:
        model = Item
        fields = ['id', 'name', 'code', 'unit', 'current_stock', 'sale_price', 'is_low_stock']


class ItemSerializer(serializers.ModelSerializer):
    """Detailed serializer for Item with nested batches"""
    batches = BatchSerializer(many=True, read_only=True)
    is_low_stock = serializers.BooleanField(read_only=True)
    batch_count = serializers.SerializerMethodField()
    has_bom = serializers.SerializerMethodField()
    
    class Meta:
        model = Item
        fields = '__all__'
        read_only_fields = ['current_stock', 'average_cost', 'created_at', 'updated_at']
    
    def get_batch_count(self, obj):
        return obj.batches.count()
    
    def get_has_bom(self, obj):
        return hasattr(obj, 'bom')
