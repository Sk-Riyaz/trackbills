from rest_framework import serializers
from trackbills.serializers import BaseModelSerializer
from .models import Recipe, RecipeIngredient, StockLedger
from items.models import Item


class RecipeIngredientSerializer(BaseModelSerializer):
    """
    Serializer for individual recipe ingredients.
    Used nested within Recipe serializers.
    """
    raw_material_name = serializers.CharField(source='raw_material.name', read_only=True)
    raw_material_code = serializers.CharField(source='raw_material.code', read_only=True)
    raw_material_unit = serializers.CharField(
        source='raw_material.get_unit_display', read_only=True)
    purchase_price = serializers.DecimalField(
        source='raw_material.purchase_price',
        max_digits=10,
        decimal_places=2,
        read_only=True
    )
    available_stock = serializers.DecimalField(
        source='raw_material.current_stock',
        max_digits=10,
        decimal_places=2,
        read_only=True,
    )
    total_cost = serializers.SerializerMethodField()

    class Meta:
        model = RecipeIngredient
        fields = [
            'id',
            'raw_material',
            'raw_material_name',
            'raw_material_code',
            'raw_material_unit',
            'purchase_price',
            'quantity_needed',
            'available_stock',
            'total_cost'
        ]

    def get_total_cost(self, obj):
        price = obj.raw_material.purchase_price or 0
        return price * obj.quantity_needed


class RecipeListSerializer(BaseModelSerializer):
    """
    Lightweight serializer for recipe list views.
    """
    finished_product_name = serializers.CharField(source='finished_product.name', read_only=True)
    finished_product_code = serializers.CharField(source='finished_product.code', read_only=True)
    ingredient_count = serializers.SerializerMethodField()

    class Meta:
        model = Recipe
        fields = [
            'id',
            'finished_product',
            'finished_product_name',
            'finished_product_code',
            'ingredient_count',
            'is_active'
        ]

    def get_ingredient_count(self, obj):
        return obj.ingredients.count()


class RecipeDetailSerializer(BaseModelSerializer):
    """
    Detailed serializer for recipe views with full nested ingredients.
    """
    finished_product_details = serializers.SerializerMethodField()
    ingredients = RecipeIngredientSerializer(many=True, read_only=True)

    class Meta:
        model = Recipe
        fields = [
            'id',
            'finished_product',
            'finished_product_details',
            'description',
            'ingredients',
            'is_active',
            'created_at',
            'updated_at'
        ]

    def get_finished_product_details(self, obj):
        """Return detailed information about the finished product"""
        return {
            'id': obj.finished_product.id,
            'name': obj.finished_product.name,
            'code': obj.finished_product.code,
            'unit': obj.finished_product.get_unit_display(),
        }


class RecipeWriteSerializer(BaseModelSerializer):
    """
    Serializer for creating and updating recipes with nested ingredients.
    Handles atomic creation/update of the recipe and its ingredients.
    """
    ingredients = RecipeIngredientSerializer(many=True)
    finished_product = serializers.PrimaryKeyRelatedField(
        queryset=Item.objects.none(), required=False, allow_null=True)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # 2. FIX: Manually filter the queryset based on the request context
        # This ensures the dropdown only shows items belonging to THIS tenant
        request = self.context.get('request')
        if request and hasattr(request, 'user') and request.user.is_authenticated:
            try:
                # Assuming you have a helper or the manager handles it via thread-locals
                # But explicit filtering is always safer in serializers:
                org = request.user.profile.organization
                if org:
                    self.fields['finished_product'].queryset = Item.objects.filter(organization=org)
            except (AttributeError, Item.DoesNotExist):
                pass
        else:
             self.fields['finished_product'].queryset = Item.objects.none()

    class Meta:
        model = Recipe
        fields = ['id', 'finished_product', 'description', 'ingredients', 'is_active']

    def validate_ingredients(self, value):
        if not value:
            raise serializers.ValidationError("A recipe must have at least one ingredient.")

        for ingredient in value:
            if ingredient['quantity_needed'] <= 0:
                raise serializers.ValidationError("Ingredient quantity must be greater than 0.")

        return value

    def validate(self, data):
        """
        Check that the finished product is not an ingredient of itself
        and that it is marked as a manufacturing item.
        """
        finished_product = data.get('finished_product')

        # During update, if finished_product is not provided, use the instance's product
        if finished_product is None and self.instance:
            finished_product = self.instance.finished_product

        if finished_product:
            # Check if it's already a manufacturing item
            is_manuf = finished_product.is_manufacturing

            # If not, check if it's being enabled in the current request (nested validation)
            if not is_manuf and self.parent:
                # If nested in ItemWriteSerializer, check the parent's data
                parent_data = getattr(self.parent, 'initial_data', {})
                if parent_data.get('is_manufacturing') is True:
                    is_manuf = True

            if not is_manuf:
                raise serializers.ValidationError({
                    "finished_product": f"The item '{finished_product.name}' is not marked for manufacturing and cannot have a recipe."
                })

        ingredients = data.get('ingredients', [])

        for ingredient in ingredients:
            raw_material = ingredient.get('raw_material')
            if raw_material == finished_product:
                raise serializers.ValidationError({
                    "ingredients": f"The finished product '{finished_product.name}' cannot be used as an ingredient in its own recipe."
                })

            if raw_material and raw_material.is_manufacturing:
                raise serializers.ValidationError({
                    "ingredients": f"The ingredient '{raw_material.name}' "
                    "is a manufactured item. Ingredients cannot be items "
                    "that are themselves manufactured"
                })

        return data

    def create(self, validated_data):
        ingredients_data = validated_data.pop('ingredients')
        recipe = Recipe.objects.create(**validated_data)

        for ingredient_data in ingredients_data:
            RecipeIngredient.objects.create(recipe=recipe, **ingredient_data)

        # Update finished product's purchase price based on recipe cost
        recipe.update_finished_product_price()

        return recipe

    def update(self, instance, validated_data):
        ingredients_data = validated_data.pop('ingredients', None)

        # Update Recipe header fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        if ingredients_data is not None:
            # Simple approach for ingredients: replace all
            # In a production app, you might want to match IDs to update/delete selectively
            instance.ingredients.all().delete()
            for ingredient_data in ingredients_data:
                RecipeIngredient.objects.create(recipe=instance, **ingredient_data)

            # Update finished product's purchase price based on recipe cost
            instance.update_finished_product_price()

        return instance

class ManufacturingSerializer(serializers.Serializer):
    finished_product_id = serializers.IntegerField()
    quantity = serializers.IntegerField()
    production_date = serializers.DateField(required=False)


class StockLedgerSerializer(BaseModelSerializer):
    item_name = serializers.CharField(source='item.name', read_only=True)
    production_order_number = serializers.CharField(source='production_order.order_number', read_only=True)
    transaction_type_display = serializers.CharField(source='get_transaction_type_display', read_only=True)
    date = serializers.CharField(source='production_order.production_date', read_only=True)

    class Meta:
        model = StockLedger
        fields = [
            'id',
            'item',
            'item_name',
            'date',
            'quantity',
            'transaction_type',
            'transaction_type_display',
            'production_order',
            'production_order_number',
            'notes'
        ]
