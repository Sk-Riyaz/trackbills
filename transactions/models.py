from django.db import models
from django.utils import timezone
from parties.models import Party
from items.models import Item
import logging

logger = logging.getLogger(__name__)

class Transaction(models.Model):
    """Model for purchase and sale transactions"""
    
    TRANSACTION_TYPE_CHOICES = [
        ('PURCHASE', 'Purchase'),
        ('SALE', 'Sale'),
    ]
    
    transaction_number = models.CharField(max_length=50, unique=True, editable=False)
    transaction_type = models.CharField(max_length=10, choices=TRANSACTION_TYPE_CHOICES)
    party = models.ForeignKey(Party, on_delete=models.PROTECT, related_name='transactions')
    transaction_date = models.DateField(default=timezone.now)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    notes = models.TextField(blank=True, null=True)
    
    # Soft delete fields
    is_deleted = models.BooleanField(default=False)
    deleted_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-transaction_date', '-created_at']
    
    def __str__(self):
        return f"{self.transaction_number} - {self.get_transaction_type_display()} - {self.party.name}"
    
    def save(self, *args, **kwargs):
        """Generate transaction number if not exists"""
        if not self.transaction_number:
            # Generate unique transaction number
            prefix = 'PUR' if self.transaction_type == 'PURCHASE' else 'SAL'
            last_transaction = Transaction.objects.filter(
                transaction_type=self.transaction_type
            ).order_by('-id').first()
            
            if last_transaction and last_transaction.transaction_number:
                # Extract number from last transaction
                try:
                    last_num = int(last_transaction.transaction_number.split('-')[1])
                    new_num = last_num + 1
                except (IndexError, ValueError):
                    new_num = 1
            else:
                new_num = 1
            
            self.transaction_number = f"{prefix}-{new_num:05d}"
        
        super().save(*args, **kwargs)
    
    def calculate_total(self):
        """Calculate total from all transaction items"""
        # Store old amount for signal handler
        self._old_total_amount = self.total_amount
        
        total = self.items.aggregate(
            total=models.Sum('amount')
        )['total'] or 0
        self.total_amount = total
        self.save(update_fields=['total_amount'])
        return total


class TransactionItem(models.Model):
    """Model for individual line items in a transaction"""
    
    transaction = models.ForeignKey(Transaction, on_delete=models.CASCADE, related_name='items')
    item = models.ForeignKey(Item, on_delete=models.PROTECT)
    batch = models.ForeignKey('items.Batch', on_delete=models.PROTECT, null=True, blank=True, 
                               help_text="Optional batch tracking")
    quantity = models.DecimalField(max_digits=10, decimal_places=2)
    rate = models.DecimalField(max_digits=10, decimal_places=2, help_text="Price per unit")
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=0, help_text="Discount amount")
    amount = models.DecimalField(max_digits=10, decimal_places=2, help_text="(Quantity × Rate) - Discount")
    
    class Meta:
        ordering = ['id']
    
    def __str__(self):
        batch_info = f" (Batch: {self.batch.batch_number})" if self.batch else ""
        return f"{self.item.name}{batch_info} - {self.quantity} {self.item.unit}"
    
    def save(self, *args, **kwargs):
        """Calculate amount and update stock (item-level and batch-level)"""
        # Calculate amount
        self.amount = (self.quantity * self.rate) - self.discount
        
        # Check if this is an update or new record
        is_new = self.pk is None
        old_quantity = 0
        old_batch = None
        
        if not is_new:
            # Get old values before update
            old_item = TransactionItem.objects.get(pk=self.pk)
            old_quantity = old_item.quantity
            old_batch = old_item.batch
        
        super().save(*args, **kwargs)
        
        # Update stock after saving
        self._update_stock(is_new, old_quantity, old_batch)
    
    def _update_stock(self, is_new, old_quantity=0, old_batch=None):
        """Update item and batch stock levels based on transaction type"""
        quantity_change = self.quantity if is_new else (self.quantity - old_quantity)
        logger.info(f"Updating stock for {self.item.name}: {quantity_change}")
        # Determine stock change based on transaction type
        if self.transaction.transaction_type == 'PURCHASE':
            stock_change = quantity_change  # Increase stock
        else:  # SALE
            stock_change = -quantity_change  # Decrease stock
        
        # Update batch stock if batch is specified
        if self.batch:
            # Revert old batch stock if batch changed
            if old_batch and old_batch != self.batch and not is_new:
                old_stock_change = -old_quantity if self.transaction.transaction_type == 'PURCHASE' else old_quantity
                old_batch.current_stock += old_stock_change
                old_batch.save(update_fields=['current_stock'])
            
            # Update new batch stock
            self.batch.current_stock += stock_change
            self.batch.save(update_fields=['current_stock'])
        
        # Always update item-level stock (for unbatched tracking)
        self.item.current_stock += stock_change
        self.item.save(update_fields=['current_stock'])
    
    def delete(self, *args, **kwargs):
        """Reverse stock changes when item is deleted"""
        # Reverse stock change
        if self.transaction.transaction_type == 'PURCHASE':
            stock_change = -self.quantity  # Reverse increase
        else:  # SALE
            stock_change = self.quantity  # Reverse decrease
        
        # Update batch stock if applicable
        if self.batch:
            self.batch.current_stock += stock_change
            self.batch.save(update_fields=['current_stock'])
        
        # Update item stock
        self.item.current_stock += stock_change
        self.item.save(update_fields=['current_stock'])
        
        super().delete(*args, **kwargs)
