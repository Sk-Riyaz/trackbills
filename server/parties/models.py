from django.db import models
from organizations.models import Organization
from trackbills.tenant_utils import TenantAwareModelMixin, TenantManager
from django.core.validators import RegexValidator
from django.db.models.functions import Lower
from django.utils import timezone


class Address(models.Model):
    """Model for addresses"""

    line1 = models.CharField(max_length=100, blank=True, null=True)
    line2 = models.CharField(max_length=100, blank=True, null=True)
    city = models.CharField(max_length=50, blank=True, null=True)
    state = models.CharField(max_length=50, blank=True, null=True)
    pincode = models.CharField(max_length=10, blank=True, null=True)
    country = models.CharField(max_length=50, blank=True, null=True)

    def __str__(self):
        return f"{self.line1}, {self.city}, {self.state}, {self.pincode}, {self.country}"


class Party(TenantAwareModelMixin, models.Model):
    """Model for customers and suppliers"""

    PARTY_TYPE_CHOICES = [
        ('CUSTOMER', 'Customer'),
        ('SUPPLIER', 'Supplier'),
        ('BOTH', 'Both'),
    ]

    name = models.CharField(max_length=200)
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name='parties', null=True, blank=True)
    contact_no = models.CharField(max_length=15, blank=True, null=True,
                                  validators=[RegexValidator(regex=r'^\d{10}$')])

    email = models.EmailField(blank=True, null=True)
    address = models.ForeignKey(Address, on_delete=models.CASCADE,
                                blank=True, null=True, related_name="party_address")
    billing_address = models.ForeignKey(
        Address, on_delete=models.CASCADE, blank=True, null=True, related_name="party_billing_address")

    # Financial fields
    credit_limit = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    opening_balance = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    balance = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        help_text="Current balance: Positive = To Receive, Negative = To Pay"
    )

    # For future GST support
    gstin = models.CharField(max_length=15, blank=True, null=True, verbose_name="GSTIN")

    created_at = models.DateTimeField(default=timezone.now, editable=False)
    updated_at = models.DateTimeField(default=timezone.now, editable=False)

    class Meta:
        db_table = "parties"
        verbose_name_plural = "Parties"
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                Lower('name'),
                name='unique_party_name_case_insensitive',
                violation_error_message="A party with this name already exists."
            )
        ]
    
    objects = TenantManager()

    def __str__(self):
        return f"{self.name}"

    def save(self, *args, **kwargs):
        """Initialize balance with opening balance on first save and always set updated_at to UTC"""
        # Set updated_at to current UTC time on every save
        self.updated_at = timezone.now()

        # Initialize balance with opening balance on first save
        if not self.pk and self.balance == 0:
            self.balance = self.opening_balance

        super().save(*args, **kwargs)
