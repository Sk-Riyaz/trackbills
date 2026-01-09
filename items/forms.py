from django import forms
from .models import Item


class ItemForm(forms.ModelForm):
    class Meta:
        model = Item
        fields = [
            'name', 'code', 'description', 'unit',
            'purchase_price', 'sale_price', 'low_stock_alert'
        ]
        widgets = {
            'name': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Enter Item Name'}),
            'code': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Enter SKU/Item Code (optional)'}),
            'description': forms.Textarea(attrs={'class': 'form-control', 'rows': 3, 'placeholder': 'Enter description (optional)'}),
            'unit': forms.Select(attrs={'class': 'form-control'}),
            'purchase_price': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.01', 'min': '0'}),
            'sale_price': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.01', 'min': '0'}),
            'low_stock_alert': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.01', 'min': '0'}),
        }
    
    def clean_name(self):
        name = self.cleaned_data.get('name')
        if name:
            # Check for duplicate name (case-insensitive)
            qs = Item.objects.filter(name__iexact=name)
            
            # Exclude current instance if editing
            if self.instance and self.instance.pk:
                qs = qs.exclude(pk=self.instance.pk)
            
            if qs.exists():
                raise forms.ValidationError("An item with this name already exists.")
        
        return name
    
    def clean_code(self):
        code = self.cleaned_data.get('code')
        # Only check for duplicates if code is provided (it's optional)
        if code:
            # Check for duplicate code (case-insensitive)
            qs = Item.objects.filter(code__iexact=code)
            
            # Exclude current instance if editing
            if self.instance and self.instance.pk:
                qs = qs.exclude(pk=self.instance.pk)
            
            if qs.exists():
                raise forms.ValidationError("An item with this code already exists.")
        
        return code
    
    def clean_purchase_price(self):
        price = self.cleaned_data.get('purchase_price')
        if price and price < 0:
            raise forms.ValidationError("Purchase price cannot be negative.")
        return price
    
    def clean_sale_price(self):
        price = self.cleaned_data.get('sale_price')
        if price and price < 0:
            raise forms.ValidationError("Sale price cannot be negative.")
        return price


class BatchForm(forms.ModelForm):
    class Meta:
        model = Item.objects.model._meta.get_field('batches').related_model  # Get Batch model
        fields = ['batch_number', 'manufacturing_date', 'expiry_date']
        widgets = {
            'batch_number': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Enter batch number'}),
            'manufacturing_date': forms.DateInput(attrs={'class': 'form-control', 'type': 'date'}),
            'expiry_date': forms.DateInput(attrs={'class': 'form-control', 'type': 'date'}),
        }
    
    def __init__(self, *args, item=None, **kwargs):
        super().__init__(*args, **kwargs)
        self.item = item
    
    def clean_batch_number(self):
        batch_number = self.cleaned_data.get('batch_number')
        if batch_number and self.item:
            # Import Batch model
            from items.models import Batch
            
            # Check for duplicate batch number for this item (case-insensitive)
            qs = Batch.objects.filter(item=self.item, batch_number__iexact=batch_number)
            
            # Exclude current instance if editing
            if self.instance and self.instance.pk:
                qs = qs.exclude(pk=self.instance.pk)
            
            if qs.exists():
                raise forms.ValidationError(
                    f"A batch with number '{batch_number}' already exists for this item."
                )
        
        return batch_number
    
    def clean(self):
        cleaned_data = super().clean()
        manufacturing_date = cleaned_data.get('manufacturing_date')
        expiry_date = cleaned_data.get('expiry_date')
        
        if manufacturing_date and expiry_date:
            if expiry_date <= manufacturing_date:
                raise forms.ValidationError("Expiry date must be after manufacturing date.")
        
        return cleaned_data
