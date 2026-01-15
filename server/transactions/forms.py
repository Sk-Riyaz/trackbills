from django import forms

from .models import Transaction, TransactionItem
from parties.models import Party
import logging


logger = logging.getLogger(__name__)


class TransactionForm(forms.ModelForm):
    class Meta:
        model = Transaction
        fields = ['party', 'transaction_date', 'notes']
        widgets = {
            'party': forms.Select(attrs={'class': 'form-control'}),
            'transaction_date': forms.DateInput(attrs={'class': 'form-control', 'type': 'date'}),
            'notes': forms.Textarea(attrs={
                'class': 'form-control',
                'rows': 3,
                'placeholder': 'Add notes (optional)'
            }),
        }
    
    def __init__(self, *args, **kwargs):
        # Extract transaction_type before calling super().__init__
        transaction_type = kwargs.pop('transaction_type', None)
        super().__init__(*args, **kwargs)
        
        # Filter parties based on transaction type if needed
        if transaction_type:
            # You can filter parties here based on transaction type if needed
            # For now, showing all parties
            self.fields['party'].queryset = Party.objects.all()
        else:
            self.fields['party'].queryset = Party.objects.all()


class TransactionItemForm(forms.ModelForm):
    class Meta:
        model = TransactionItem
        fields = ['item', 'batch', 'quantity', 'rate', 'discount']
        widgets = {
            'item': forms.Select(attrs={'class': 'form-control item-item'}),
            'batch': forms.Select(attrs={'class': 'form-control item-batch'}),
            'quantity': forms.NumberInput(attrs={
                'class': 'form-control item-quantity', 'step': '0.01', 'min': '0'
            }),
            'rate': forms.NumberInput(attrs={'class': 'form-control item-rate', 'step': '0.01', 'min': '0'}),
            'discount': forms.NumberInput(attrs={
                'class': 'form-control item-discount', 'step': '0.01', 'min': '0', 'value': '0'
            }),
        }



class TransactionItemFormSet(forms.BaseInlineFormSet):
    """Custom formset to prevent duplicate items in a transaction"""
    
    def clean(self):
        """Validate that no duplicate items exist"""
        if any(self.errors):
            # Don't validate if there are already errors
            return
        
        items = []
        duplicates = []
        
        for form in self.forms:
            if form.cleaned_data and not form.cleaned_data.get('DELETE'):
                item = form.cleaned_data.get('item')
                batch = form.cleaned_data.get('batch')
                
                # Create unique key (item + batch combo)
                # Same item with different batches is allowed
                key = (item.id if item else None, batch.id if batch else None)
                
                logger.debug(f"Key: {key}, {items}, {duplicates}")
                if key in items and item:
                    logger.debug(f"Duplicate item: {item.name}, {key}")
                    duplicates.append(item.name)
                    form.add_error('item', 'Duplicate item')
                elif key not in items:
                    items.append(key)
        
        if duplicates:
            raise forms.ValidationError(
                f"Duplicate items found: {', '.join(set(duplicates))}. "
                "Each item can only appear once per transaction."
            )


# Inline formset for transaction items
TransactionItemFormSet = forms.inlineformset_factory(
    Transaction,
    TransactionItem,
    formset=TransactionItemFormSet,
    form=TransactionItemForm,
    extra=0,
    can_delete=True,
    min_num=1,
    validate_min=True,
)
