from rest_framework import serializers
# from .models import BillOfMaterials, BOMLineItem, ProductionOrder, StockLedger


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
