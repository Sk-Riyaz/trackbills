from django import forms
from .models import Party


class PartyForm(forms.ModelForm):
    class Meta:
        model = Party
        fields = [
            'name', 'contact_no', 'email', 
            'address', 'credit_limit', 'opening_balance', 'gstin'
        ]
        widgets = {
            'name': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Enter party name'}),
            'contact_no': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Enter contact number'}),
            'email': forms.EmailInput(attrs={'class': 'form-control', 'placeholder': 'Enter email (optional)'}),
            'address': forms.Textarea(attrs={'class': 'form-control', 'rows': 3, 'placeholder': 'Enter address (optional)'}),
            'credit_limit': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.01'}),
            'opening_balance': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.01'}),
            'gstin': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Enter GSTIN (optional)'}),
        }
    
    def clean_name(self):
        name = self.cleaned_data.get('name')
        if name:
            # Check for case-insensitive duplicates
            qs = Party.objects.filter(name__iexact=name)
            
            # If editing, exclude the current instance
            if self.instance and self.instance.pk:
                qs = qs.exclude(pk=self.instance.pk)
            
            if qs.exists():
                raise forms.ValidationError(
                    f"A party with the name '{name}' already exists."
                )
        
        return name
