from django.db import models
from organizations.models import Organization
from django.utils import timezone
from items.models import Item
from trackbills.tenant_utils import TenantAwareModelMixin, TenantManager


# class BillOfMaterials(models.Model):
#     """
#     Recipe for manufacturing a finished product from raw materials.
#     Defines what ingredients and quantities are needed to make 1 unit of finished product.
#     """
#     finished_product = models.OneToOneField(
#         Item,
#         on_delete=models.PROTECT,
#         related_name='bom',
#         help_text="The item that will be manufactured"
#     )
#     description = models.CharField(max_length=255, blank=True)
#     overhead_cost = models.DecimalField(
#         max_digits=10,
#         decimal_places=2,
#         default=0,
#         help_text="Additional cost per unit (labor, packaging, etc.)"
#     )
#     is_active = models.BooleanField(default=True)

#     created_at = models.DateTimeField(auto_now_add=True)
#     updated_at = models.DateTimeField(auto_now=True)

#     class Meta:
#         db_table = 'manufacturing_bom'
#         verbose_name = 'Bill of Materials'
#         verbose_name_plural = 'Bills of Materials'

#     def __str__(self):
#         return f"BOM for {self.finished_product.name}"

#     def calculate_cost(self, quantity=1):
#         """Calculate total cost to produce given quantity"""
#         material_cost = sum(
#             item.quantity * quantity * item.raw_material.average_cost
#             for item in self.ingredients.all()
#         )
#         return material_cost + (self.overhead_cost * quantity)


# class BOMLineItem(models.Model):
#     """
#     Individual ingredient/component in a Bill of Materials.
#     Specifies how much of a raw material is needed per unit of finished product.
#     """
#     bom = models.ForeignKey(
#         BillOfMaterials,
#         on_delete=models.CASCADE,
#         related_name='ingredients'
#     )
#     raw_material = models.ForeignKey(
#         Item,
#         on_delete=models.PROTECT,
#         related_name='used_in_boms',
#         help_text="The raw material/component needed"
#     )
#     quantity = models.DecimalField(
#         max_digits=10,
#         decimal_places=3,
#         help_text="Quantity needed per unit of finished product"
#     )
#     notes = models.CharField(max_length=255, blank=True)

#     class Meta:
#         db_table = 'manufacturing_bom_line_item'
#         unique_together = [('bom', 'raw_material')]

#     def __str__(self):
#         return f"{self.quantity} × {self.raw_material.name}"


class ProductionOrder(TenantAwareModelMixin, models.Model):
    """
    Record of a manufacturing operation.
    Tracks what was produced, when, and at what cost.
    """
    STATUS_CHOICES = [
        ('DRAFT', 'Draft'),
        ('IN_PROGRESS', 'In Progress'),
        ('COMPLETED', 'Completed'),
        ('CANCELLED', 'Cancelled'),
    ]

    order_number = models.CharField(max_length=50, unique=True, editable=False)
    finished_product = models.ForeignKey(
        Item,
        on_delete=models.PROTECT,
        related_name='production_orders'
    )
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name='production_orders', null=True, blank=True)
    quantity_to_produce = models.DecimalField(max_digits=10, decimal_places=2)
    quantity_produced = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='DRAFT')
    production_date = models.DateField(default=timezone.now)

    total_cost = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Total manufacturing cost (calculated when processed)"
    )
    notes = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'manufacturing_production_order'
        ordering = ['-production_date', '-created_at']

    objects = TenantManager()

    def __str__(self):
        return f"{self.order_number} - {self.finished_product.name}"

    def save(self, *args, **kwargs):
        if not self.order_number:
            # Generate order number: PRD-YYYYMMDD-XXX
            from django.db.models import Max
            today = timezone.now().strftime('%Y%m%d')
            prefix = f'PRD-{today}-'

            last_order = ProductionOrder.objects.filter(
                order_number__startswith=prefix
            ).aggregate(Max('order_number'))['order_number__max']

            if last_order:
                last_num = int(last_order.split('-')[-1])
                new_num = last_num + 1
            else:
                new_num = 1

            self.order_number = f'{prefix}{new_num:03d}'

        super().save(*args, **kwargs)


class StockLedger(TenantAwareModelMixin, models.Model):
    """
    Complete audit trail of all stock movements.
    Every transaction (purchase, sale, manufacturing) creates ledger entries.
    """
    TRANSACTION_TYPES = [
        ('PURCHASE', 'Purchase'),
        ('SALE', 'Sale'),
        ('MFG_IN', 'Manufactured'),
        ('MFG_OUT', 'Consumption'),
        ('ADJUSTMENT', 'Stock Adjustment'),
    ]

    item = models.ForeignKey(
        Item,
        on_delete=models.PROTECT,
        related_name='stock_ledger'
    )
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name='stock_ledger_entries', null=True, blank=True)
    date = models.DateTimeField(auto_now_add=True)
    quantity = models.DecimalField(
        max_digits=10,
        decimal_places=3,
        help_text="Positive for additions, negative for deductions"
    )
    transaction_type = models.CharField(max_length=20, choices=TRANSACTION_TYPES)

    # References to source transactions
    production_order = models.ForeignKey(
        ProductionOrder,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='ledger_entries'
    )
    transaction = models.ForeignKey(
        'transactions.Transaction',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='ledger_entries'
    )

    notes = models.CharField(max_length=255, blank=True)
    batch = models.ForeignKey(
        'items.Batch',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='stock_ledger_entries'
    )

    class Meta:
        db_table = 'manufacturing_stock_ledger'
        ordering = ['-date']

    objects = TenantManager()

    def __str__(self):
        return f"{self.get_transaction_type_display()}: {self.item.name} ({self.quantity:+.2f})"


class Recipe(TenantAwareModelMixin, models.Model):
    """
    Recipe header for manufacturing a finished product.
    A product has one primary recipe defining its composition.
    """
    finished_product = models.OneToOneField(
        Item,
        on_delete=models.PROTECT,
        related_name='recipe',
        help_text="The item that will be manufactured"
    )
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name='recipes', null=True, blank=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'manufacturing_recipe'
        verbose_name = 'Recipe'
        verbose_name_plural = 'Recipes'

    objects = TenantManager()

    def __str__(self):
        return f"Recipe for {self.finished_product.name}"

    def calculate_total_cost(self):
        """Calculate total cost of ingredients for this recipe"""
        total_cost = 0
        for ingredient in self.ingredients.all():
            # Use raw material's purchase price for calculation
            price = ingredient.raw_material.purchase_price or 0
            total_cost += price * ingredient.quantity_needed
        return total_cost

    def update_finished_product_price(self):
        """Update the purchase price of the finished product based on recipe cost"""
        total_cost = self.calculate_total_cost()
        self.finished_product.purchase_price = total_cost
        self.finished_product.save(update_fields=['purchase_price'])
        return total_cost


class RecipeIngredient(models.Model):
    """
    Individual ingredient in a Recipe.
    Specifies how much of a raw material is needed per unit of finished product.
    """
    recipe = models.ForeignKey(
        Recipe,
        on_delete=models.CASCADE,
        related_name='ingredients'
    )
    raw_material = models.ForeignKey(
        Item,
        on_delete=models.PROTECT,
        related_name='used_in_recipes',
        help_text="The raw material needed"
    )
    quantity_needed = models.DecimalField(
        max_digits=10,
        decimal_places=3,
        help_text="Quantity needed per unit of finished product"
    )

    class Meta:
        db_table = 'manufacturing_recipe_ingredient'
        unique_together = ('recipe', 'raw_material')

    def __str__(self):
        return f"{self.quantity_needed} × {self.raw_material.name}"
