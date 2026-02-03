import logging
from django.db import transaction
from django.core.exceptions import ValidationError
from django.utils import timezone
from django.db.models import Sum
from decimal import Decimal
from .models import Recipe, RecipeIngredient, ProductionOrder, StockLedger
from items.models import Item, ItemBatch

logger = logging.getLogger(__name__)


def validate_stock_availability(recipe, quantity):
    """
    Check if there's enough raw material stock to manufacture the given quantity.
    Returns list of items with insufficient stock.
    """
    insufficient_items = []

    for ingredient in recipe.ingredients.all():
        required_qty = Decimal(str(ingredient.quantity_needed)) * quantity
        raw_material = ingredient.raw_material

        if raw_material.is_batch_tracking:
            # For batch-tracked items, sum up available stock from non-expired batches
            available_qty = ItemBatch.objects.filter(
                item=raw_material,
                current_stock__gt=0,
            ).aggregate(total_stock=Sum('current_stock'))['total_stock'] or Decimal('0')
        else:
            available_qty = raw_material.current_stock

        if available_qty < required_qty:
            insufficient_items.append({
                'item': raw_material.name,
                'required': required_qty,
                'available': available_qty,
                'shortage': required_qty - available_qty
            })

    return insufficient_items


@transaction.atomic
def manufacture_item(finished_product_id, qty_to_make, production_date=None):
    """
    Process manufacturing of a product based on its recipe.
    1. Validate recipe exists
    2. Validate stock availability
    3. Deduct ingredients from stock
    4. Add finished product to stock
    """
    try:
        logger.info(f"Initiating manufacturing of item {finished_product_id}, qty={qty_to_make}")
        product = Item.objects.get(id=finished_product_id)
        qty_to_make = Decimal(qty_to_make)
        
        # Default to today if not provided
        if not production_date:
            production_date = timezone.now().date()

        if not product.is_manufacturing:
            logger.warning(f"Item {product.name} (ID: {finished_product_id}) is not marked for manufacturing.")
            return False, f"The item '{product.name}' is not marked for manufacturing and cannot be manufactured."

        if qty_to_make <= 0:
            logger.warning(f"Invalid quantity to manufacture for item {product.name} (ID: {finished_product_id}): {qty_to_make}")
            return False, "Quantity to manufacture must be greater than zero."

        # Get the recipe
        try:
            recipe = product.recipe
        except Recipe.DoesNotExist:
            logger.error(f"No recipe defined for item {product.name} (ID: {finished_product_id}).")
            return False, f"No recipe defined for {product.name}. Please create a recipe first."

        if not recipe.is_active:
            logger.warning(f"Recipe for {product.name} (ID: {finished_product_id}) is inactive.")
            return False, f"The recipe for {product.name} is currently inactive."

        # Validate stock availability
        insufficient = validate_stock_availability(recipe, qty_to_make)
        if insufficient:
            details = ", ".join(
                [f"{i['item']} (Need {i['required']}, Have {i['available']})" for i in insufficient])
            logger.warning(f"Insufficient stock for ingredients to manufacture {product.name}: {details}")
            raise ValidationError(f"Insufficient stock for ingredients: {details}")

        # Create Production Order
        production_order = ProductionOrder.objects.create(
            finished_product=product,
            quantity_to_produce=qty_to_make,
            quantity_produced=qty_to_make,  # Assuming full production
            status='COMPLETED',
            total_cost=0,  # Will calculate below
            production_date=production_date
        )

        # Deduct Ingredients and create StockLedger entries for raw materials
        cost_to_make = Decimal('0')
        for ingredient in recipe.ingredients.all():
            total_needed = Decimal(str(ingredient.quantity_needed)) * qty_to_make
            raw_material = ingredient.raw_material

            if raw_material.is_batch_tracking:
                # Deduct from batches (FIFO)
                item_batches = ItemBatch.objects.filter(
                    item=raw_material,
                    current_stock__gt=0,
                ).order_by('batch__batch_number')

                deducted_from_batches = 0
                for item_batch in item_batches:
                    if total_needed <= 0:
                        break

                    qty_to_deduct_from_batch = min(total_needed, item_batch.current_stock)

                    item_batch.current_stock -= qty_to_deduct_from_batch
                    item_batch.save(update_fields=['current_stock'])

                    raw_material.current_stock -= qty_to_deduct_from_batch
                    raw_material_cost = qty_to_deduct_from_batch * item_batch.purchase_price
                    cost_to_make += raw_material_cost
                    total_needed -= qty_to_deduct_from_batch
                    deducted_from_batches += qty_to_deduct_from_batch

                    # Record raw material batch consumption
                    StockLedger.objects.create(
                        item=raw_material,
                        quantity=-qty_to_deduct_from_batch,
                        transaction_type='MFG_OUT',
                        production_order=production_order,
                        notes=f"Consumed {qty_to_deduct_from_batch} from batch {item_batch.batch.batch_number} for Production Order {production_order.order_number}",
                        batch=item_batch.batch
                    )

                if total_needed > 0:
                    logger.error(f"Failed to deduct all needed stock for batch-tracked item {raw_material.name}. Still needed: {total_needed}")
                    raise ValidationError(f"Insufficient stock for batch-tracked item {raw_material.name} to complete manufacturing. Still needed: {total_needed}")

            else:
                # Deduct from general stock
                if raw_material.current_stock < total_needed:
                    logger.error(f"Insufficient stock for item {raw_material.name}. Needed: {total_needed}, Available: {raw_material.current_stock}")
                    raise ValidationError(f"Insufficient stock for item {raw_material.name} to complete manufacturing. Needed: {total_needed}, Available: {raw_material.current_stock}")

                raw_material.current_stock -= total_needed
                raw_material_cost = total_needed * raw_material.purchase_price
                cost_to_make += raw_material_cost

                # Record raw material consumption
                StockLedger.objects.create(
                    item=raw_material,
                    quantity=-total_needed,
                    transaction_type='MFG_OUT',
                    production_order=production_order,
                    notes=f"Consumed for Production Order {production_order.order_number}"
                )
            raw_material.save(update_fields=['current_stock'])

        # Update production order total cost
        production_order.total_cost = cost_to_make
        production_order.save(update_fields=['total_cost'])

        # Add Finished Product and create StockLedger entry for finished product
        product.current_stock += qty_to_make
        product.purchase_price = cost_to_make / qty_to_make if qty_to_make else Decimal('0')  # Update average cost
        product.save(update_fields=['current_stock', 'purchase_price'])

        # Record finished product creation
        StockLedger.objects.create(
            item=product,
            quantity=qty_to_make,  # Positive for addition
            transaction_type='MFG_IN',
            production_order=production_order,
            notes=f"Produced by Production Order {production_order.order_number}"
        )

        logger.info(f"Successfully manufactured {qty_to_make} {product.name} (Production Order: {production_order.order_number})")
        return production_order, f"Successfully manufactured {qty_to_make} {product.name}."

    except Item.DoesNotExist:
        logger.error(f"Product with ID {finished_product_id} not found during manufacturing attempt.")
        return False, "Product not found."
    except Exception as e:
        logger.exception(f"An unexpected error occurred during manufacturing of item {finished_product_id}.")
        return False, str(e)


@transaction.atomic
def delete_production_order(production_order_id):
    """
    Delete a production order and reverse all stock changes.

    This will:
    1. Reverse finished product stock (remove what was added)
    2. Restore raw material stock (add back what was consumed)
    3. Delete all associated stock ledger entries
    4. Delete the production order
    """
    try:
        logger.info(f"Initiating deletion of Production Order {production_order_id}")
        production_order = ProductionOrder.objects.get(id=production_order_id)

        # Get all stock ledger entries for this production order
        ledger_entries = StockLedger.objects.filter(production_order=production_order)

        # Reverse each stock ledger entry
        for entry in ledger_entries:
            item = Item.objects.select_for_update().get(id=entry.item.id)  # Refresh from DB

            # Reverse the stock change
            item.current_stock -= entry.quantity  # Subtract the original change (reverses it)
            item.save(update_fields=['current_stock'])

            # If this was a batch-tracked consumption, we need to restore batch stock
            if entry.transaction_type == 'MFG_OUT' and entry.batch:
                try:
                    item_batch = ItemBatch.objects.get(item=item, batch=entry.batch)
                    # Restore the batch stock (entry.quantity is negative, so subtracting adds)
                    item_batch.current_stock -= entry.quantity
                    item_batch.save(update_fields=['current_stock'])
                    logger.debug(f"Restored {-entry.quantity} to batch {entry.batch.id} for {item.name}")
                except ItemBatch.DoesNotExist:
                    logger.warning(f"ItemBatch not found for batch_id={entry.batch.id}, item={item.name}")

        # Delete all ledger entries
        ledger_entries.delete()

        # Delete the production order
        order_number = production_order.order_number
        production_order.delete()

        logger.info(f"Successfully deleted Production Order {order_number} and reversed all stock changes")
        return True, f"Production Order {order_number} deleted successfully."

    except ProductionOrder.DoesNotExist:
        logger.error(f"Production Order with ID {production_order_id} not found")
        return False, "Production Order not found."
    except Exception as e:
        logger.exception(f"Error deleting production order {production_order_id}")
        return False, str(e)
