from django import forms
from .models import Receipe
from items.models import Item
from django.db import models


# class BillOfMaterialsForm(forms.ModelForm):
#     class Meta:
#         model = BillOfMaterials
#         fields = ['finished_product', 'description', 'overhead_cost', 'is_active']
#         widgets = {
#             'finished_product': forms.Select(attrs={'class': 'form-control'}),
#             'description': forms.Textarea(attrs={
#                 'class': 'form-control',
#                 'rows': 2,
#                 'placeholder': 'Optional description of the manufacturing process'
#             }),
#             'overhead_cost': forms.NumberInput(attrs={
#                 'class': 'form-control',
#                 'step': '0.01',
#                 'min': '0',
#                 'placeholder': 'Additional cost per unit (labor, packaging, etc.)'
#             }),
#             'is_active': forms.CheckboxInput(attrs={'class': 'form-check-input'}),
#         }
    
#     def __init__(self, *args, **kwargs):
#         super().__init__(*args, **kwargs)
#         # Only show items that don't already have a BOM, unless we're editing
#         if self.instance and self.instance.pk:
#             # Editing - include current finished_product
#             self.fields['finished_product'].queryset = Item.objects.filter(
#                 models.Q(bom__isnull=True) | models.Q(pk=self.instance.finished_product.pk)
#             )
#         else:
#             # Creating - only items without BOM
#             self.fields['finished_product'].queryset = Item.objects.filter(bom__isnull=True)


# class BOMLineItemForm(forms.ModelForm):
#     class Meta:
#         model = BOMLineItem
#         fields = ['raw_material', 'quantity', 'notes']
#         widgets = {
#             'raw_material': forms.Select(attrs={'class': 'form-control'}),
#             'quantity': forms.NumberInput(attrs={
#                 'class': 'form-control',
#                 'step': '0.001',
#                 'min': '0.001',
#                 'placeholder': 'Qty needed per unit'
#             }),
#             'notes': forms.TextInput(attrs={
#                 'class': 'form-control',
#                 'placeholder': 'Optional notes'
#             }),
#         }


# # Formset for BOM ingredients
# from django.forms import inlineformset_factory

# BOMLineItemFormSet = inlineformset_factory(
#     BillOfMaterials,
#     BOMLineItem,
#     form=BOMLineItemForm,
#     extra=3,
#     can_delete=True,
#     min_num=1,
#     validate_min=True,
# )


# class ProductionOrderForm(forms.ModelForm):
#     class Meta:
#         model = ProductionOrder
#         fields = ['finished_product', 'quantity_to_produce', 'production_date', 'notes']
#         widgets = {
#             'finished_product': forms.Select(attrs={'class': 'form-control'}),
#             'quantity_to_produce': forms.NumberInput(attrs={
#                 'class': 'form-control',
#                 'step': '0.01',
#                 'min': '0.01',
#                 'placeholder': 'Quantity to manufacture'
#             }),
#             'production_date': forms.DateInput(attrs={
#                 'class': 'form-control',
#                 'type': 'date'
#             }),
#             'notes': forms.Textarea(attrs={
#                 'class': 'form-control',
#                 'rows': 3,
#                 'placeholder': 'Optional notes about this production run'
#             }),
#         }
    
#     def __init__(self, *args, **kwargs):
#         super().__init__(*args, **kwargs)
#         # Only show items that have an active BOM
#         self.fields['finished_product'].queryset = Item.objects.filter(
#             bom__isnull=False,
#             bom__is_active=True
#         )


class FinishedProductForm(forms.Form):
    """Form for selecting the finished product"""
    finished_product = forms.ModelChoiceField(
        queryset=Item.objects.all(),
        widget=forms.Select(attrs={'class': 'form-control'}),
        label='Finished Product',
        help_text='The item that will be manufactured from these ingredients'
    )


class ReceipeIngredientForm(forms.Form):
    """Form for a single ingredient in a recipe"""
    raw_material = forms.ModelChoiceField(
        queryset=Item.objects.all(),
        widget=forms.Select(attrs={'class': 'form-control'}),
        label='Raw Material',
        required=False
    )
    quantity_needed = forms.DecimalField(
        max_digits=10,
        decimal_places=2,
        widget=forms.NumberInput(attrs={
            'class': 'form-control',
            'step': '0.01',
            'min': '0.01',
            'placeholder': 'Quantity'
        }),
        label='Quantity Needed',
        required=False
    )
    
    def clean(self):
        """Validate that both fields are filled together or both are empty"""
        cleaned_data = super().clean()
        raw_material = cleaned_data.get('raw_material')
        quantity_needed = cleaned_data.get('quantity_needed')
        
        # If this form is marked for deletion, skip validation
        if cleaned_data.get('DELETE'):
            return cleaned_data
        
        # Check if only one field is filled (partial completion)
        if raw_material and not quantity_needed:
            raise forms.ValidationError('Please enter a quantity for the selected raw material.')
        elif quantity_needed and not raw_material:
            raise forms.ValidationError('Please select a raw material for the entered quantity.')
        
        return cleaned_data


# Formset for recipe ingredients
from django.forms import formset_factory

ReceipeFormSet = formset_factory(
    ReceipeIngredientForm,
    extra=2,  # Start with 5 empty rows
    can_delete=True,
    min_num=1,
    validate_min=True,
)

