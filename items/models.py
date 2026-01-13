from enum import unique
from django.db import models
from django.db.models.functions import Lower


class Item(models.Model):
    """Model for Items"""
    
    UNIT_CHOICES = [
        ('Unit', 'Unit'),
        ('KG', 'Kilogram'),
        ('G', 'Gram'),
        ('L', 'Litre'),
        ('ML', 'Millilitre'),
        ('M', 'Metre'),
        ('FT', 'Feet'),
        ('BOX', 'Box'),
        ('DOZEN', 'Dozen'),
    ]
    
    name = models.CharField(max_length=200)
    code = models.CharField(max_length=50, blank=True, null=True, help_text="SKU/Item Code")
    description = models.TextField(blank=True, null=True)
    unit = models.CharField(max_length=10, choices=UNIT_CHOICES, default=None)
    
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
    low_stock_alert = models.DecimalField(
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
        return self.current_stock <= self.low_stock_alert if self.low_stock_alert > 0 else False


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
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'items_batch'
        unique_together = [('item', 'batch_number')]
        ordering = ['-created_at']  # LIFO ordering for purchases
        verbose_name_plural = "Batches"
    
    def __str__(self):
        return f"{self.item.name} - Batch {self.batch_number}"
    
    def is_expired(self):
        """Check if batch is expired"""
        if not self.expiry_date:
            return False
        from django.utils import timezone
        return self.expiry_date < timezone.now().date()
