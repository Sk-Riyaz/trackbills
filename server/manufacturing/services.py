from django.db import transaction
from django.core.exceptions import ValidationError
from .models import Recipe, RecipeIngredient
from items.models import Item


def validate_stock_availability(recipe, quantity):
    """
    Check if there's enough raw material stock to manufacture the given quantity.
    Returns list of items with insufficient stock.
    """
    insufficient_items = []

    for ingredient in recipe.ingredients.all():
        required_qty = float(ingredient.quantity_needed) * float(quantity)
        available_qty = float(ingredient.raw_material.current_stock)

        if available_qty < required_qty:
            insufficient_items.append({
                'item': ingredient.raw_material.name,
                'required': required_qty,
                'available': available_qty,
                'shortage': required_qty - available_qty
            })

    return insufficient_items


@transaction.atomic
def manufacture_item(finished_product_id, qty_to_make):
    """
    Process manufacturing of a product based on its recipe.
    1. Validate recipe exists
    2. Validate stock availability
    3. Deduct ingredients from stock
    4. Add finished product to stock
    """
    try:
        product = Item.objects.get(id=finished_product_id)
        qty_to_make = float(qty_to_make)

        if not product.is_manufacturing:
            return False, f"The item '{product.name}' is not marked for manufacturing and cannot be manufactured."

        if qty_to_make <= 0:
            return False, "Quantity to manufacture must be greater than zero."

        # Get the recipe
        try:
            recipe = product.recipe
        except Recipe.DoesNotExist:
            return False, f"No recipe defined for {product.name}. Please create a recipe first."

        if not recipe.is_active:
            return False, f"The recipe for {product.name} is currently inactive."

        # Validate stock availability
        insufficient = validate_stock_availability(recipe, qty_to_make)
        if insufficient:
            details = ", ".join(
                [f"{i['item']} (Need {i['required']}, Have {i['available']})" for i in insufficient])
            return False, f"Insufficient stock for ingredients: {details}"

        # Deduct Ingredients
        for ingredient in recipe.ingredients.all():
            total_needed = float(ingredient.quantity_needed) * qty_to_make
            ingredient.raw_material.current_stock -= total_needed
            ingredient.raw_material.save(update_fields=['current_stock'])

        # Add Finished Product
        product.current_stock += qty_to_make
        # Optionally update cost based on ingredient costs here if needed
        product.save(update_fields=['current_stock'])

        return True, f"Successfully manufactured {qty_to_make} {product.name}."

    except Item.DoesNotExist:
        return False, "Product not found."
    except Exception as e:
        return False, str(e)
