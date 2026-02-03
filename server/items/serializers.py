from rest_framework import serializers
from trackbills.serializers import BaseModelSerializer
from .models import Item, Batch, Unit, Category, ItemBatch
from django.db.models.functions import Lower
from manufacturing.serializers import RecipeDetailSerializer, RecipeWriteSerializer
from manufacturing.models import Recipe


class UnitSerializer(BaseModelSerializer):
    """Serializer for Units"""

    class Meta:
        model = Unit
        fields = '__all__'
        read_only_fields = ['created_at', 'updated_at', 'organization']


class CategorySerializer(BaseModelSerializer):
    """Serializer for Categories"""

    class Meta:
        model = Category
        fields = '__all__'
        read_only_fields = ['created_at', 'updated_at', 'organization']
        unique_together = ('name',)


class BatchSerializer(BaseModelSerializer):
    """Serializer for Item Batches (Metadata only)"""
    is_expired = serializers.BooleanField(read_only=True)

    class Meta:
        model = Batch
        fields = ['id', 'batch_number', 'manufacturing_date', 'expiry_date', 'is_expired', 'created_at', 'updated_at']
        read_only_fields = ['created_at', 'updated_at']


class ItemBatchSerializer(BaseModelSerializer):
    """Serializer for Item-Batch mapping with stock and price"""
    batch_number = serializers.CharField(source='batch.batch_number', read_only=True)
    manufacturing_date = serializers.DateField(source='batch.manufacturing_date', read_only=True)
    expiry_date = serializers.DateField(source='batch.expiry_date', read_only=True)
    is_expired = serializers.BooleanField(source='batch.is_expired', read_only=True)

    class Meta:
        model = ItemBatch
        fields = ['id', 'batch', 'batch_number', 'manufacturing_date', 'expiry_date', 
                  'purchase_price', 'current_stock', 'opening_stock', 'is_expired']


class ItemListSerializer(BaseModelSerializer):
    """Lightweight serializer for list views"""
    is_low_stock = serializers.BooleanField(read_only=True)
    unit = UnitSerializer(read_only=True)
    categories = CategorySerializer(many=True, read_only=True)

    class Meta:
        model = Item
        fields = ['id', 'name', 'code', 'unit', 'categories',
                  'current_stock', 'purchase_price', 'sale_price', 'is_low_stock', 'is_batch_tracking']


class BatchChildSerializer(BaseModelSerializer):
    """Serializer for nested batch operations in ItemWriteSerializer"""
    purchase_price = serializers.DecimalField(max_digits=10, decimal_places=2, required=False)
    opening_stock = serializers.DecimalField(max_digits=10, decimal_places=2, required=False)

    class Meta:
        model = Batch
        fields = ['id', 'batch_number', 'manufacturing_date', 'expiry_date', 'purchase_price', 'opening_stock']
        extra_kwargs = {
            'batch_number': {'validators': []}
        }


class ItemWriteSerializer(BaseModelSerializer):
    """Serializer for creating/updating items (write operations only)"""

    def to_internal_value(self, data):
        """Filter out null values from categories before validation"""
        if 'categories' in data and isinstance(data['categories'], list):
            # Create a mutable copy of data and filter out null values
            data = data.copy()
            data['categories'] = [cat for cat in data['categories'] if cat is not None]
        return super().to_internal_value(data)

    class Meta:
        model = Item
        fields = [
            'id', 'name', 'code', 'description', 'unit', 'categories', 'batches',
            'purchase_price', 'sale_price', 'sale_discount_percentage', 'sale_discount_amount',
            'is_manufacturing', 'is_batch_tracking',
            'opening_stock', 'current_stock', 'min_stock_qty', 'average_cost',
            'recipe', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'current_stock',
                            'average_cost', 'created_at', 'updated_at', 'batches']

    recipe = RecipeWriteSerializer(required=False, allow_null=True)

    def validate_is_manufacturing(self, value):
        """Check if item can be marked as manufacturing product"""
        if value and self.instance and self.instance.used_in_recipes.exists():
            raise serializers.ValidationError(
                "This item is used as an ingredient in one or more recipes. "
                "Items used as ingredients cannot be marked as manufactured products."
            )
        return value

    def create(self, validated_data):
        recipe_data = validated_data.pop('recipe', None)

        # If it's a manufactured item, purchase_price should come from its recipe
        if validated_data.get('is_manufacturing') and 'purchase_price' in validated_data:
            validated_data.pop('purchase_price')

        item = super().create(validated_data)

        if recipe_data and item.is_manufacturing:
            recipe_data['finished_product'] = item
            recipe_serializer = RecipeWriteSerializer(context=self.context)
            recipe_serializer.create(recipe_data)
        
        return item

    def update(self, instance, validated_data):
        recipe_data = validated_data.pop('recipe', None)

        # Validation: If item is used as an ingredient, it cannot be a manufactured product
        if validated_data.get('is_manufacturing') and instance.used_in_recipes.exists():
            raise serializers.ValidationError({
                "is_manufacturing": "This item is used as an ingredient in one or more recipes. "
                "Items used as ingredients cannot be marked as manufactured products."
            })

        # If it's a manufactured item, purchase_price should come from its recipe
        is_manuf = validated_data.get('is_manufacturing', instance.is_manufacturing)
        if is_manuf and 'purchase_price' in validated_data:
            # We remove it from validated_data so super().update() doesn't overwrite it
            # unless it's the recipe logic doing the update (which it doesn't do here)
            validated_data.pop('purchase_price')

        instance = super().update(instance, validated_data)

        if instance.is_manufacturing and recipe_data:
            recipe_data['finished_product'] = instance
            try:
                recipe_instance = Recipe.objects.get(finished_product=instance)
                recipe_serializer = RecipeWriteSerializer(
                    recipe_instance, context=self.context)
                recipe_serializer.update(recipe_instance, recipe_data)
            except Recipe.DoesNotExist:
                recipe_serializer = RecipeWriteSerializer(context=self.context)
                recipe_serializer.create(recipe_data)

        return instance


class ItemSerializer(BaseModelSerializer):
    """Detailed serializer for Item with nested batches (read operations)"""
    batches = ItemBatchSerializer(source='item_batches', many=True, read_only=True)
    recipe = RecipeDetailSerializer(read_only=True)
    is_low_stock = serializers.BooleanField(read_only=True)
    batch_count = serializers.SerializerMethodField()
    unit = UnitSerializer(read_only=True)
    categories = CategorySerializer(many=True, read_only=True)

    class Meta:
        model = Item
        fields = '__all__'
        read_only_fields = ['current_stock', 'average_cost', 'created_at', 'updated_at']

    def get_batch_count(self, obj):
        return obj.batches.count()


class BulkItemSerializer(serializers.Serializer):
    """Serializer for bulk create/update operations on items"""
    items = serializers.ListField(
        child=ItemWriteSerializer(),
        allow_empty=False,
        help_text="List of item objects to create or update"
    )

    def validate_items(self, value):
        """Validate that items list is not empty"""
        if not value:
            raise serializers.ValidationError("Items list cannot be empty")
        return value

    def create(self, validated_data):
        """Process bulk create/update for items"""
        items_data = validated_data.get('items', [])
        results = []
        created_count = 0
        updated_count = 0
        failed_count = 0

        for idx, item_data in enumerate(items_data):
            try:
                # Check if item exists by name (case-insensitive)
                item_name = item_data.get('name')

                if not item_name:
                    failed_count += 1
                    results.append({
                        'status': 'error',
                        'index': idx,
                        'errors': {'name': ['This field is required']},
                        'data': item_data
                    })
                    continue

                # Look up existing item by name (case-insensitive)
                existing_item = Item.objects.filter(name__iexact=item_name).first()

                if existing_item:
                    # Update existing item
                    # item_data is already validated by the child serializer
                    serializer = ItemWriteSerializer()
                    try:
                        item = serializer.update(existing_item, item_data)
                        updated_count += 1
                        results.append({
                            'status': 'updated',
                            'index': idx,
                            'data': ItemSerializer(item).data
                        })
                    except Exception as e:
                        failed_count += 1
                        results.append({
                            'status': 'error',
                            'index': idx,
                            'errors': {'detail': str(e)},
                            'data': item_data
                        })
                else:
                    # Create new item
                    # item_data is already validated by the child serializer
                    serializer = ItemWriteSerializer()
                    try:
                        item = serializer.create(item_data)
                        created_count += 1
                        results.append({
                            'status': 'created',
                            'index': idx,
                            'data': ItemSerializer(item).data
                        })
                    except Exception as e:
                        failed_count += 1
                        results.append({
                            'status': 'error',
                            'index': idx,
                            'errors': {'detail': str(e)},
                            'data': item_data
                        })

            except Exception as e:
                failed_count += 1
                results.append({
                    'status': 'error',
                    'index': idx,
                    'errors': {'detail': str(e)},
                    'data': item_data
                })

        return {
            'created': created_count,
            'updated': updated_count,
            'failed': failed_count,
            'results': results
        }
