from django.db import models
from organizations.models import Organization
from trackbills.tenant_utils import TenantAwareModelMixin, TenantManager
from django.utils import timezone
from parties.models import Party
from items.models import Item
import logging

logger = logging.getLogger(__name__)


class Transaction(TenantAwareModelMixin, models.Model):
    """Model for purchase and sale transactions"""

    TRANSACTION_TYPE_CHOICES = [
        ('PURCHASE', 'Purchase'),
        ('SALE', 'Sale'),
    ]

    transaction_number = models.CharField(max_length=50, unique=True, editable=False)
    transaction_type = models.CharField(max_length=10, choices=TRANSACTION_TYPE_CHOICES)
    party = models.ForeignKey(Party, on_delete=models.PROTECT, related_name='transactions')
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name='transactions', null=True, blank=True)
    transaction_date = models.DateTimeField(default=timezone.now)

    # Financial fields
    shipping_charges = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    txn_discount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    paid_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0,
                                     help_text="Amount paid (for purchase) or received (for sale)")

    notes = models.TextField(blank=True, null=True)

    # Soft delete fields
    is_deleted = models.BooleanField(default=False)
    deleted_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-transaction_date', '-created_at']

    objects = TenantManager()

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
        """Calculate total from all transaction items, shipping, and discounts"""
        # Store old amount for signal handler
        self._old_total_amount = self.total_amount

        items_total = self.items.aggregate(
            total=models.Sum('amount')
        )['total'] or 0

        self.total_amount = items_total + self.shipping_charges - self.txn_discount
        self.save(update_fields=['total_amount'])
        return self.total_amount


class TransactionItem(models.Model):
    """Model for individual line items in a transaction"""

    transaction = models.ForeignKey(Transaction, on_delete=models.CASCADE, related_name='items')
    item = models.ForeignKey(Item, on_delete=models.PROTECT)
    batch = models.ForeignKey('items.Batch', on_delete=models.PROTECT, null=True, blank=True,
                              help_text="Optional batch tracking")

    # This is the quantity of the item being purchased or sold
    quantity = models.DecimalField(max_digits=10, decimal_places=2)

    # This is the txn_item_price of the item being purchased or sold
    txn_item_price = models.DecimalField(max_digits=10, decimal_places=2, help_text="Price per unit")

    # This is the txn_item_discount amount on the item being purchased or sold
    txn_item_discount = models.DecimalField(max_digits=10, decimal_places=2,
                                            default=0, help_text="Discount amount")

    # This is the amount of the item being purchased or sold
    amount = models.DecimalField(max_digits=10, decimal_places=2,
                                 help_text="(Quantity × Rate) - Discount")

    class Meta:
        db_table = 'txn_line_items'
        ordering = ['id']

    def __str__(self):
        batch_info = f" (Batch: {self.batch.batch_number})" if self.batch else ""
        return f"{self.item.name}{batch_info} - {self.quantity} {self.item.unit}"

    def save(self, *args, **kwargs):
        """Calculate line item amount"""
        self.amount = (self.quantity * self.txn_item_price) - self.txn_item_discount
        super().save(*args, **kwargs)

