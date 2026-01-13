from enum import unique
from django.db import models
from django.db.models.functions import Lower
from django.utils import timezone


class Unit(models.Model):
    name = models.CharField(max_length=10)
    short_name = models.CharField(max_length=10)
    is_deletable = models.BooleanField(default=True)
    is_editable = models.BooleanField(default=True)
    
    def __str__(self):
        return self.name

class Item(models.Model):
    """Model for Items"""
    
    name = models.CharField(max_length=200)
    code = models.CharField(max_length=50, blank=True, null=True, help_text="SKU/Item Code")
    description = models.TextField(blank=True, null=True)
    unit = models.ForeignKey(Unit, on_delete=models.PROTECT)
    
    # Pricing
    purchase_price = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True, default=0, help_text="Default purchase rate")
    sale_price = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True, default=0, help_text="Default sale rate")
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=0, help_text="Default discount")
    
    # Stock management
    current_stock = models.DecimalField(
        max_digits=10, 
        decimal_places=2, 
        default=0,
        help_text="Auto-updated on transactions"
    )
    min_stock_qty = models.DecimalField(
        max_digits=10, 
        decimal_places=2, 
        default=0,
        help_text="Alert when stock falls below this level"
    )
    average_cost = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        help_text="Weighted average cost per unit (for manufacturing)"
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'items'
        ordering = ['name']
        constraints = [
            models.UniqueConstraint(
                Lower('name'),
                name='unique_item_name_case_insensitive',
                violation_error_message="An item with this name already exists."
            ),
            models.UniqueConstraint(
                Lower('code'),
                name='unique_item_code_case_insensitive',
                violation_error_message="An Item with this code already exists."
            )
        ]
    
    def __str__(self):
        return f"{self.name} ({self.code or 'No Code'})"
    
    def is_low_stock(self):
        """Check if item is low on stock"""
        return self.current_stock <= self.min_stock_qty if self.min_stock_qty > 0 else False


class Batch(models.Model):
    """Model for Item batches - optional batch tracking per Item"""
    
    item = models.ForeignKey(Item, on_delete=models.CASCADE, related_name='batches')
    batch_number = models.CharField(max_length=50)
    manufacturing_date = models.DateField(blank=True, null=True)
    expiry_date = models.DateField(blank=True, null=True)
    current_stock = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        help_text="Auto-updated on transactions"
    )
    opening_stock = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        help_text="Opening stock for the batch"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'items_stock_tracking'
        unique_together = [('item', 'batch_number')]
        ordering = ['-created_at']  # LIFO ordering for purchases
        verbose_name_plural = "Stock Tracking"
    
    def __str__(self):
        return f"{self.item.name} - {self.batch_number}"
    
    def is_expired(self):
        """Check if batch is expired"""
        if not self.expiry_date:
            return False
        return self.expiry_date < timezone.now().date()
