from django.db import models
from django.core.validators import RegexValidator
from django.db.models.functions import Lower


class Party(models.Model):
    """Model for customers and suppliers"""
    
    PARTY_TYPE_CHOICES = [
        ('CUSTOMER', 'Customer'),
        ('SUPPLIER', 'Supplier'),
        ('BOTH', 'Both'),
    ]
    
    name = models.CharField(max_length=200)
    contact_no = models.CharField(max_length=15, blank=True, null=True, validators=[RegexValidator(regex=r'^\d{10}$')])

    email = models.EmailField(blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    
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
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name_plural = "Parties"
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                Lower('name'),
                name='unique_party_name_case_insensitive',
                violation_error_message="A party with this name already exists."
            )
        ]
    
    def __str__(self):
        return f"{self.name} ({self.get_party_type_display()})"
    
    def save(self, *args, **kwargs):
        """Initialize balance with opening balance on first save"""
        if not self.pk and self.balance == 0:
            self.balance = self.opening_balance
        super().save(*args, **kwargs)
