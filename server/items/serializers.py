from rest_framework import serializers
from trackbills.serializers import BaseModelSerializer
from .models import Item, Batch, Unit, Category
from django.db.models.functions import Lower


class UnitSerializer(BaseModelSerializer):
    """Serializer for Units"""

    class Meta:
        model = Unit
        fields = '__all__'
        read_only_fields = ['created_at', 'updated_at']


class CategorySerializer(BaseModelSerializer):
    """Serializer for Categories"""

    class Meta:
        model = Category
        fields = '__all__'
        read_only_fields = ['created_at', 'updated_at']
        unique_together = ('name',)


class BatchSerializer(BaseModelSerializer):
    """Serializer for Item Batches"""
    is_expired = serializers.BooleanField(read_only=True)
    item_name = serializers.CharField(source='item.name', read_only=True)

    class Meta:
        model = Batch
        fields = '__all__'
        read_only_fields = ['created_at', 'updated_at']


class ItemListSerializer(BaseModelSerializer):
    """Lightweight serializer for list views"""
    is_low_stock = serializers.BooleanField(read_only=True)
    unit = UnitSerializer(read_only=True)
    categories = CategorySerializer(many=True, read_only=True)

    class Meta:
        model = Item
        fields = ['id', 'name', 'code', 'unit', 'categories',
                  'current_stock', 'sale_price', 'is_low_stock']


class BatchChildSerializer(BaseModelSerializer):
    """Serializer for nested batch operations (excluding item reference)"""
    class Meta:
        model = Batch
        fields = ['id', 'batch_number', 'manufacturing_date',
                  'expiry_date', 'current_stock', 'opening_stock']
        read_only_fields = ['current_stock']
        extra_kwargs = {
            'batch_number': {'validators': []}
        }


class ItemWriteSerializer(BaseModelSerializer):
    """Serializer for creating/updating items (write operations only)"""
    # Support nested batch objects for write operations
    # batches = BatchChildSerializer(many=True, required=False)
    # unit = UnitSerializer(read_only=False)
    # categories = CategorySerializer(many=True, read_only=False)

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
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'current_stock',
                            'average_cost', 'created_at', 'updated_at', 'batches']

    # def create(self, validated_data):
    #     # Extract nested batch data if provided
    #     batches_data = validated_data.pop('batches', [])
    #     unit_data = validated_data.pop('unit', [])
    #     categories_data = validated_data.pop('categories', [])

    #     # Create unit if nested data was provided
    #     if unit_data:
    #         unit, created = Unit.objects.get_or_create(**unit_data)
    #         validated_data['unit'] = unit

    #     # Create item
    #     item = Item.objects.create(**validated_data)

    #     print(item)
    #     # Create categories if nested data was provided
    #     if categories_data:
    #         categories = []
    #         for category_data in categories_data:
    #             category, created = Category.objects.get_or_create(**category_data)
    #             categories.append(category)
    #         item.categories.set(categories)

    #     print(categories)
    #     # Create batches if nested data was provided
    #     if batches_data:
    #         batches = []
    #         for batch_data in batches_data:
    #             batch_number = batch_data.get('batch_number')
    #             defaults = batch_data.copy()
    #             if batch_number:
    #                 defaults.pop('batch_number', None)
    #                 batch, created = Batch.objects.get_or_create(
    #                     batch_number=batch_number,
    #                     defaults=defaults
    #                 )
    #                 batches.append(batch)
    #         item.batches.set(batches)

    #     return item

    # def update(self, instance, validated_data):
    #     # Extract nested batch data if provided
    #     batches_data = validated_data.pop('batches', [])

    #     # Update item fields
    #     for key, value in validated_data.items():
    #         setattr(instance, key, value)
    #     instance.save()

    #     # Update or create batches if nested data was provided
    #     if batches_data:
    #         exclude_ids = []
    #         for batch_data in batches_data:
    #             batch_id = batch_data.get('id')
    #             if batch_id:
    #                 # Update existing batch
    #                 batch = Batch.objects.filter(id=batch_id, item=instance).first()
    #                 if batch:
    #                     for key, value in batch_data.items():
    #                         if key != 'id':  # Don't update ID
    #                             setattr(batch, key, value)
    #                     batch.save()
    #                     exclude_ids.append(batch.id)
    #             else:
    #                 # Create new batch
    #                 batch = Batch.objects.create(item=instance, **batch_data)
    #                 exclude_ids.append(batch.id)

    #         # Optional: Delete batches not in the list?
    #         # Party serializer doesn't delete addresses (it only has one address field).
    #         # For lists, we might want to delete missing ones, or just add/update.
    #         # Given "apply behaviour of PartyWriteSerializer", which is ambiguous on list deletion,
    #         # I'll stick to add/update to be safe and avoid data loss unless requested.

    #     return instance


class ItemSerializer(BaseModelSerializer):
    """Detailed serializer for Item with nested batches (read operations)"""
    batches = BatchSerializer(many=True, read_only=True)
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
