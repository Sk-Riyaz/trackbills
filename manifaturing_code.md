## The Core Models (BOM)

```
class BillOfMaterial(models.Model):
    """
    The Recipe. Defines how to make 1 unit of a Finished Product.
    Example: 1 'Honey Jar 500g' needs 500g 'Bulk Honey' + 1 'Empty Jar'
    """
    finished_product = models.OneToOneField(
        Product, 
        on_delete=models.CASCADE, 
        related_name='bom'
    )
    description = models.CharField(max_length=255, blank=True)
    
    # You can add 'labour_cost' or 'overhead_cost' here for advanced costing
    overhead_cost = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)

class BOMLineItem(models.Model):
    """
    The Ingredients for the Recipe.
    """
    bom = models.ForeignKey(BillOfMaterial, on_delete=models.CASCADE, related_name='ingredients')
    raw_material = models.ForeignKey(Product, on_delete=models.PROTECT)
    
    # How much raw material is needed for 1 unit of Finished Product?
    quantity = models.DecimalField(max_digits=10, decimal_places=3) 
    
    def __str__(self):
        return f"{self.quantity} of {self.raw_material} for {self.bom.finished_product}"
```

## The Transaction Models (The "Action")

```
from django.utils import timezone

class ProductionOrder(models.Model):
    """
    The event of manufacturing. 
    "I made 20 jars today."
    """
    date = models.DateTimeField(default=timezone.now)
    finished_product = models.ForeignKey(Product, on_delete=models.PROTECT)
    quantity_produced = models.DecimalField(max_digits=10, decimal_places=2)
    
    # Snapshot of costs at the moment of production (Crucial for History)
    total_cost = models.DecimalField(max_digits=12, decimal_places=2, blank=True, null=True)
    
    notes = models.TextField(blank=True)

    def save(self, *args, **kwargs):
        # Calculate cost logic would go here or in a service method
        super().save(*args, **kwargs)

class StockLedger(models.Model):
    """
    The Audit Trail. EVERY stock change (Purchase, Sale, Mfg) creates a row here.
    This replaces the simple "+/-" logic.
    """
    TRANSACTION_TYPES = [
        ('PURCHASE', 'Purchase'),
        ('SALE', 'Sale'),
        ('MFG_IN', 'Manufacturing Output'), # Finished Good increasing
        ('MFG_OUT', 'Manufacturing Input'), # Raw Material decreasing
        ('ADJUST', 'Adjustment'),
    ]

    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    date = models.DateTimeField(auto_now_add=True)
    quantity = models.DecimalField(max_digits=10, decimal_places=3) # Positive or Negative
    transaction_type = models.CharField(max_length=20, choices=TRANSACTION_TYPES)
    
    # GenericForeignKey can be used here to link to PurchaseBill, SaleInvoice, or ProductionOrder
    # For simplicity, we can just use an ID reference or specific nullable FKs
    production_order = models.ForeignKey(ProductionOrder, null=True, blank=True, on_delete=models.SET_NULL)
    
    def __str__(self):
        return f"{self.transaction_type}: {self.product.name} ({self.quantity})"
```

## The Logic (The "Service Layer")

```
from django.db import transaction

@transaction.atomic
def create_manufacturing_entry(finished_product_id, qty_to_make):
    """
    Logic:
    1. Fetch the BOM (Recipe).
    2. Calculate total cost of raw materials.
    3. Deduct Raw Materials (Stock Ledger: MFG_OUT).
    4. Add Finished Goods (Stock Ledger: MFG_IN).
    5. Update Average Cost of Finished Good.
    """
    
    finished_prod = Product.objects.get(id=finished_product_id)
    bom = finished_prod.bom # Access the recipe
    
    total_batch_cost = 0
    
    # 1. Create the Production Order Record
    production_order = ProductionOrder.objects.create(
        finished_product=finished_prod,
        quantity_produced=qty_to_make
    )

    # 2. Loop through ingredients to deduct stock
    for item in bom.ingredients.all():
        required_qty = item.quantity * qty_to_make
        
        # Validation: Check negative stock
        if item.raw_material.current_stock < required_qty:
             raise ValidationError(f"Not enough stock for {item.raw_material.name}")

        # Calculate cost for this ingredient
        ingredient_cost = required_qty * item.raw_material.average_cost
        total_batch_cost += ingredient_cost

        # DEDUCT Raw Material
        StockLedger.objects.create(
            product=item.raw_material,
            quantity=-required_qty, # Negative
            transaction_type='MFG_OUT',
            production_order=production_order
        )
        
        # Update Raw Material Current Stock (Denormalized)
        item.raw_material.current_stock -= required_qty
        item.raw_material.save()

    # Add Overhead Costs (e.g. Packing Labour)
    total_batch_cost += (bom.overhead_cost * qty_to_make)

    # 3. ADD Finished Product
    StockLedger.objects.create(
        product=finished_prod,
        quantity=qty_to_make, # Positive
        transaction_type='MFG_IN',
        production_order=production_order
    )

    # 4. Update Finished Product Stock & Cost
    # Weighted Average Cost Calculation
    current_value = finished_prod.current_stock * finished_prod.average_cost
    new_value = current_value + total_batch_cost
    new_total_qty = finished_prod.current_stock + qty_to_make
    
    if new_total_qty > 0:
        finished_prod.average_cost = new_value / new_total_qty

    finished_prod.current_stock += qty_to_make
    finished_prod.save()
    
    # Save the final cost to the order for history
    production_order.total_cost = total_batch_cost
    production_order.save()

    return production_order
```