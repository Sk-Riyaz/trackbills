from django.db import transaction
from django.core.exceptions import ValidationError
# from .models import BillOfMaterials, ProductionOrder, StockLedger
from items.models import Item


# def validate_stock_availability(bom, quantity):
#     """
#     Check if there's enough raw material stock to manufacture the given quantity.
#     Returns list of items with insufficient stock.
#     """
#     insufficient_items = []
    
#     for ingredient in bom.ingredients.all():
#         required_qty = ingredient.quantity * quantity
#         if ingredient.raw_material.current_stock < required_qty:
#             insufficient_items.append({
#                 'item': ingredient.raw_material,
#                 'required': required_qty,
#                 'available': ingredient.raw_material.current_stock,
#                 'shortage': required_qty - ingredient.raw_material.current_stock
#             })
    
#     return insufficient_items


# def calculate_production_cost(bom, quantity):
#     """Calculate total cost to produce given quantity"""
#     material_cost = sum(
#         ingredient.quantity * quantity * ingredient.raw_material.average_cost
#         for ingredient in bom.ingredients.all()
#     )
#     overhead_cost = bom.overhead_cost * quantity
#     return material_cost + overhead_cost


# def update_weighted_average_cost(item, additional_qty, additional_cost):
#     """
#     Update item's average cost using weighted average method.
    
#     Formula: new_avg = (current_value + additional_value) / (current_qty + additional_qty)
#     """
#     current_value = item.current_stock * item.average_cost
#     new_value = current_value + additional_cost
#     new_total_qty = item.current_stock + additional_qty
    
#     if new_total_qty > 0:
#         item.average_cost = new_value / new_total_qty
    
#     return item.average_cost


# @transaction.atomic
# def process_production_order(production_order):
#     """
#     Process a production order:
#     1. Validate stock availability
#     2. Calculate total cost
#     3. Deduct raw materials (create MFG_OUT ledger entries)
#     4. Add finished products (create MFG_IN ledger entry)
#     5. Update average costs
#     6. Update production order status
    
#     Returns: (success: bool, message: str, cost: Decimal or None)
#     """
    
#     # Validate order hasn't been processed already
#     if production_order.status == 'COMPLETED':
#         return False, "Production order has already been completed", None
    
#     if production_order.status == 'CANCELLED':
#         return False, "Cannot process a cancelled production order", None
    
#     # Get BOM
#     try:
#         bom = production_order.finished_product.bom
#     except BillOfMaterials.DoesNotExist:
#         return False, f"No BOM defined for {production_order.finished_product.name}", None
    
#     if not bom.is_active:
#         return False, f"BOM for {production_order.finished_product.name} is inactive", None
    
#     # Validate stock availability
#     qty_to_produce = production_order.quantity_to_produce
#     insufficient = validate_stock_availability(bom, qty_to_produce)
    
#     if insufficient:
#         shortage_details = ", ".join([
#             f"{item['item'].name}: need {item['required']}, have {item['available']}"
#             for item in insufficient
#         ])
#         return False, f"Insufficient stock: {shortage_details}", None
    
#     # Calculate total cost
#     total_cost = calculate_production_cost(bom, qty_to_produce)
    
#     # Deduct raw materials
#     for ingredient in bom.ingredients.all():
#         required_qty = ingredient.quantity * qty_to_produce
        
#         # Create ledger entry for material consumption
#         StockLedger.objects.create(
#             item=ingredient.raw_material,
#             quantity=-required_qty,  # Negative for deduction
#             transaction_type='MFG_OUT',
#             production_order=production_order,
#             notes=f"Used in production of {qty_to_produce} × {production_order.finished_product.name}"
#         )
        
#         # Update raw material stock
#         ingredient.raw_material.current_stock -= required_qty
#         ingredient.raw_material.save(update_fields=['current_stock'])
    
#     # Add finished product
#     StockLedger.objects.create(
#         item=production_order.finished_product,
#         quantity=qty_to_produce,  # Positive for addition
#         transaction_type='MFG_IN',
#         production_order=production_order,
#         notes=f"Manufactured {qty_to_produce} units"
#     )
    
#     # Update finished product stock and average cost
#     finished_item = production_order.finished_product
#     update_weighted_average_cost(finished_item, qty_to_produce, total_cost)
#     finished_item.current_stock += qty_to_produce
#     finished_item.save(update_fields=['current_stock', 'average_cost'])
    
#     # Update production order
#     production_order.quantity_produced = qty_to_produce
#     production_order.total_cost = total_cost
#     production_order.status = 'COMPLETED'
#     production_order.save(update_fields=['quantity_produced', 'total_cost', 'status'])
    
#     return True, f"Successfully produced {qty_to_produce} × {production_order.finished_product.name}", total_cost

@transaction.atomic
def manufacture_item(finished_product_id, qty_to_make):
    # 1. Get the product you want to make
    product = Item.objects.get(id=finished_product_id)
    
    # 2. Find out what ingredients it needs (The Recipe)
    ingredients = product.ingredients.all() # Uses the related_name we defined
    
    # 3. Deduct the Ingredients (Raw Material)
    for item in ingredients:
        total_needed = item.quantity_needed * qty_to_make # 0.5kg * 10 = 5kg
        
        # Update the Stock Number
        item.ingredient.current_stock -= total_needed
        item.ingredient.save()
        
        # Log it
        StockEntry.objects.create(
            product=item.ingredient, 
            quantity=-total_needed, 
            reason=f"Used for making {qty_to_make} {product.name}"
        )

    # 4. Add the Finished Product
    product.current_stock += qty_to_make
    product.save()
    
    # Log it
    StockEntry.objects.create(
        product=product, 
        quantity=qty_to_make, 
        reason="Manufacturing Output"
    )
