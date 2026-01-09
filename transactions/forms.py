from django import forms
from django.forms import inlineformset_factory
from .models import Transaction, TransactionItem
from parties.models import Party


class TransactionForm(forms.ModelForm):
    class Meta:
        model = Transaction
        fields = ['transaction_type', 'party', 'transaction_date', 'notes']
        widgets = {
            'transaction_type': forms.Select(attrs={'class': 'form-control'}),
            'party': forms.Select(attrs={'class': 'form-control'}),
            'transaction_date': forms.DateInput(attrs={'class': 'form-control', 'type': 'date'}),
            'notes': forms.Textarea(attrs={'class': 'form-control', 'rows': 3, 'placeholder': 'Add notes (optional)'}),
        }
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        
        # Filter parties based on transaction type
        self.fields['party'].queryset = Party.objects.all()


class TransactionItemForm(forms.ModelForm):
    class Meta:
        model = TransactionItem
        fields = ['item', 'batch', 'quantity', 'rate', 'discount']
        widgets = {
            'item': forms.Select(attrs={'class': 'form-control item-item'}),
            'batch': forms.Select(attrs={'class': 'form-control item-batch'}),
            'quantity': forms.NumberInput(attrs={'class': 'form-control item-quantity', 'step': '0.01', 'min': '0'}),
            'rate': forms.NumberInput(attrs={'class': 'form-control item-rate', 'step': '0.01', 'min': '0'}),
            'discount': forms.NumberInput(attrs={'class': 'form-control item-discount', 'step': '0.01', 'min': '0', 'value': '0'}),
        }


# Inline formset for transaction items
TransactionItemFormSet = inlineformset_factory(
    Transaction,
    TransactionItem,
    form=TransactionItemForm,
    extra=0,
    can_delete=True,
    min_num=1,
    validate_min=True,
)
