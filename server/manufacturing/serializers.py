from rest_framework import serializers
from trackbills.serializers import BaseModelSerializer
from .models import Receipe
from items.models import Item
# from .models import BillOfMaterials, BOMLineItem, ProductionOrder, StockLedger


class ReceipeListSerializer(BaseModelSerializer):
    """
    Lightweight serializer for recipe list views.
    Includes denormalized fields for efficient display without additional queries.
    """
    finished_product_name = serializers.CharField(source='finished_product.name', read_only=True)
    finished_product_code = serializers.CharField(source='finished_product.code', read_only=True)
    raw_material_name = serializers.CharField(source='raw_material.name', read_only=True)
    raw_material_code = serializers.CharField(source='raw_material.code', read_only=True)
    
    class Meta:
        model = Receipe
        fields = [
            'id', 
            'finished_product', 
            'finished_product_name',
            'finished_product_code',
            'raw_material', 
            'raw_material_name',
            'raw_material_code',
            'quantity_needed'
        ]


class ReceipeDetailSerializer(BaseModelSerializer):
    """
    Detailed serializer for recipe views with full item information.
    Includes nested item details for both finished product and raw material.
    """
    finished_product_details = serializers.SerializerMethodField()
    raw_material_details = serializers.SerializerMethodField()
    
    class Meta:
        model = Receipe
        fields = [
            'id',
            'finished_product',
            'finished_product_details',
            'raw_material',
            'raw_material_details',
            'quantity_needed'
        ]
    
    def get_finished_product_details(self, obj):
        """Return detailed information about the finished product"""
        return {
            'id': obj.finished_product.id,
            'name': obj.finished_product.name,
            'code': obj.finished_product.code,
            'unit': obj.finished_product.get_unit_display(),
        }
    
    def get_raw_material_details(self, obj):
        """Return detailed information about the raw material"""
        return {
            'id': obj.raw_material.id,
            'name': obj.raw_material.name,
            'code': obj.raw_material.code,
            'unit': obj.raw_material.get_unit_display(),
        }


class ReceipeCreateUpdateSerializer(BaseModelSerializer):
    """
    Serializer for creating and updating recipes.
    Includes validation to ensure unique combinations and proper field requirements.
    """
    
    class Meta:
        model = Receipe
        fields = ['id', 'finished_product', 'raw_material', 'quantity_needed']
    
    def validate_quantity_needed(self, value):
        """Ensure quantity is positive"""
        if value <= 0:
            raise serializers.ValidationError("Quantity must be greater than zero.")
        return value
    
    def validate(self, data):
        """
        Validate that:
        1. Finished product and raw material are different items
        2. The combination doesn't already exist (for create operations)
        """
        finished_product = data.get('finished_product')
        raw_material = data.get('raw_material')
        
        # Check if trying to use the same item as both product and material
        if finished_product == raw_material:
            raise serializers.ValidationError(
                "Finished product and raw material cannot be the same item."
            )
        
        # Check for duplicate combinations (only for create, not update)
        if not self.instance:  # Creating new recipe
            existing = Receipe.objects.filter(
                finished_product=finished_product,
                raw_material=raw_material
            ).first()
            
            if existing:
                raise serializers.ValidationError(
                    f"A recipe already exists for {finished_product.name} using {raw_material.name}."
                )
        
        return data


# class BOMLineItemSerializer(serializers.ModelSerializer):
#     """Serializer for BOM ingredients"""
#     raw_material_name = serializers.CharField(source='raw_material.name', read_only=True)
#     raw_material_unit = serializers.CharField(source='raw_material.get_unit_display', read_only=True)
#     raw_material_avg_cost = serializers.DecimalField(source='raw_material.average_cost', max_digits=10, decimal_places=2, read_only=True)
    
#     class Meta:
#         model = BOMLineItem
#         fields = '__all__'
#         read_only_fields = ['bom']


# class BOMListSerializer(serializers.ModelSerializer):
#     """Lightweight serializer for list views"""
#     finished_product_name = serializers.CharField(source='finished_product.name', read_only=True)
#     ingredient_count = serializers.SerializerMethodField()
    
#     class Meta:
#         model = BillOfMaterials
#         fields = ['id', 'finished_product', 'finished_product_name', 'overhead_cost', 'is_active', 'ingredient_count']
    
#     def get_ingredient_count(self, obj):
#         return obj.ingredients.count()


# class BOMSerializer(serializers.ModelSerializer):
#     """Detailed serializer with nested ingredients"""
#     ingredients = BOMLineItemSerializer(many=True, read_only=True)
#     finished_product_name = serializers.CharField(source='finished_product.name', read_only=True)
#     estimated_cost_per_unit = serializers.SerializerMethodField()
    
#     class Meta:
#         model = BillOfMaterials
#         fields = '__all__'
#         read_only_fields = ['created_at', 'updated_at']
    
#     def get_estimated_cost_per_unit(self, obj):
#         return float(obj.calculate_cost(1))


# class ProductionOrderListSerializer(serializers.ModelSerializer):
#     """Lightweight serializer for list views"""
#     finished_product_name = serializers.CharField(source='finished_product.name', read_only=True)
#     status_display = serializers.CharField(source='get_status_display', read_only=True)
    
#     class Meta:
#         model = ProductionOrder
#         fields = ['id', 'order_number', 'finished_product', 'finished_product_name', 
#                   'quantity_to_produce', 'status', 'status_display', 'production_date', 'total_cost']


# class ProductionOrderSerializer(serializers.ModelSerializer):
#     """Detailed production order serializer"""
#     finished_product_name = serializers.CharField(source='finished_product.name', read_only=True)
#     status_display = serializers.CharField(source='get_status_display', read_only=True)
#     cost_per_unit = serializers.SerializerMethodField()
    
#     class Meta:
#         model = ProductionOrder
#         fields = '__all__'
#         read_only_fields = ['order_number', 'total_cost', 'quantity_produced', 'created_at', 'updated_at']
    
#     def get_cost_per_unit(self, obj):
#         if obj.total_cost and obj.quantity_produced:
#             return float(obj.total_cost / obj.quantity_produced)
#         return None


# class StockLedgerSerializer(serializers.ModelSerializer):
#     """Stock ledger serializer (read-only)"""
#     item_name = serializers.CharField(source='item.name', read_only=True)
#     transaction_type_display = serializers.CharField(source='get_transaction_type_display', read_only=True)
    
#     class Meta:
#         model = StockLedger
#         fields = '__all__'
#         read_only_fields = ['date']
