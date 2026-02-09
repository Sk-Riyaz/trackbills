from django.db import models
from trackbills.tenant_utils import TenantAwareModel
from django.db.models.functions import Lower
from django.utils import timezone


class Unit(TenantAwareModel):
    name = models.CharField(max_length=10)
    short_name = models.CharField(max_length=10)
    is_deletable = models.BooleanField(default=True)
    is_editable = models.BooleanField(default=True)

    class Meta:
        db_table = "units"
        constraints = [
            models.UniqueConstraint(
                models.F("organization"),
                Lower("name"),
                name="unique_unit_name_case_insensitive",
                violation_error_message="A unit with this name already exists.",
            ),
            models.UniqueConstraint(
                models.F("organization"),
                Lower("short_name"),
                name="unique_unit_short_name_case_insensitive",
                violation_error_message="A unit with this short name already exists.",
            ),
        ]

    def __str__(self):
        return self.name


class Category(TenantAwareModel):
    name = models.CharField(max_length=100)

    class Meta:
        db_table = "categories"
        constraints = [
            models.UniqueConstraint(
                models.F("organization"),
                Lower("name"),
                name="unique_category_name_case_insensitive",
                violation_error_message="A category with this name already exists.",
            )
        ]

    def __str__(self):
        return self.name


class Item(TenantAwareModel):
    """Model for Items"""

    name = models.CharField(max_length=200)
    code = models.CharField(
        max_length=50, blank=True, null=True, help_text="SKU/Item Code"
    )
    description = models.TextField(blank=True, null=True)
    unit = models.ForeignKey(Unit, blank=True, null=True, on_delete=models.PROTECT)
    categories = models.ManyToManyField(Category, blank=True, related_name="items")

    # Pricing
    purchase_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        blank=True,
        null=True,
        default=0,
        help_text="Default purchase txn_item_price",
    )
    sale_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        blank=True,
        null=True,
        default=0,
        help_text="Default sale txn_item_price",
    )
    sale_discount_percentage = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        help_text="Default txn_item_discount",
    )
    sale_discount_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        help_text="Default txn_item_discount",
    )

    is_manufacturing = models.BooleanField(
        default=False, help_text="Is this item a manufacturing item?"
    )
    is_batch_tracking = models.BooleanField(
        default=False, help_text="Is this item a batch tracking item?"
    )

    # Stock management
    opening_stock = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        help_text="Opening stock for the item",
    )
    current_stock = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        help_text="Auto-updated on transactions",
    )
    min_stock_qty = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        help_text="Alert when stock falls below this level",
    )
    average_cost = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        help_text="Weighted average cost per unit (for manufacturing)",
    )

    class Meta:
        db_table = "items"
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                models.F("organization"),
                Lower("name"),
                name="unique_item_name_case_insensitive",
                violation_error_message="An item with this name already exists.",
            ),
            models.UniqueConstraint(
                models.F("organization"),
                Lower("code"),
                name="unique_item_code_case_insensitive",
                violation_error_message="An Item with this code already exists.",
            ),
        ]

    def __str__(self):
        return f"{self.name} ({self.code or 'No Code'})"

    def is_low_stock(self):
        """Check if item is low on stock"""
        return (
            self.current_stock <= self.min_stock_qty
            if self.min_stock_qty > 0
            else False
        )

    def get_unit_display(self):
        return self.unit.name if self.unit else None


class Batch(TenantAwareModel):
    """Model for Item batches - optional batch tracking per Item"""

    items = models.ManyToManyField(
        Item, through="ItemBatch", related_name="batches", blank=True
    )
    batch_number = models.CharField(max_length=50)
    manufacturing_date = models.DateField(blank=True, null=True)
    expiry_date = models.DateField(blank=True, null=True)

    class Meta:
        db_table = "batches"
        ordering = ["-created_at"]  # LIFO ordering for purchases
        verbose_name_plural = "Stock Tracking"
        constraints = [
            models.UniqueConstraint(
                fields=["organization", "batch_number"],
                name="unique_batch_number",
                violation_error_message="A batch with this number already exists.",
            )
        ]

    def __str__(self):
        return self.batch_number

    def is_expired(self):
        """Check if batch is expired"""
        if not self.expiry_date:
            return False
        return self.expiry_date < timezone.now().date()


class ItemBatch(models.Model):
    """Mapping between Item and Batch with specific stock and price"""

    item = models.ForeignKey(
        Item, on_delete=models.CASCADE, related_name="item_batches"
    )
    batch = models.ForeignKey(
        Batch, on_delete=models.CASCADE, related_name="item_batches"
    )

    purchase_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        help_text="Purchase price for this specific batch",
    )
    current_stock = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        help_text="Current stock of this item in this batch",
    )
    opening_stock = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        help_text="Opening stock for the item in this batch",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "item_batches"
        unique_together = ("item", "batch")
        verbose_name_plural = "Item Batch Mappings"

    def __str__(self):
        return f"{self.item.name} - {self.batch.batch_number}"

    def is_expired(self):
        """Check if batch is expired"""
        return self.batch.is_expired()
