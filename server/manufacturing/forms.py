from django.forms import inlineformset_factory
from django import forms
from .models import Recipe, RecipeIngredient
from items.models import Item
from django.db import models


class RecipeForm(forms.ModelForm):
    """Form for the Recipe header"""
    class Meta:
        model = Recipe
        fields = ['finished_product', 'description', 'is_active']
        widgets = {
            'finished_product': forms.Select(attrs={'class': 'form-control'}),
            'description': forms.Textarea(attrs={'class': 'form-control', 'rows': 3}),
            'is_active': forms.CheckboxInput(attrs={'class': 'form-check-input'}),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Only allow selecting items marked for manufacturing
        self.fields['finished_product'].queryset = Item.objects.filter(is_manufacturing=True)

    def clean_finished_product(self):
        finished_product = self.cleaned_data.get('finished_product')
        if finished_product and not finished_product.is_manufacturing:
            raise forms.ValidationError(
                f"The item '{finished_product.name}' is not marked for manufacturing.")
        return finished_product


class RecipeIngredientForm(forms.ModelForm):
    """Form for an individual ingredient in a recipe"""
    class Meta:
        model = RecipeIngredient
        fields = ['raw_material', 'quantity_needed']
        widgets = {
            'raw_material': forms.Select(attrs={'class': 'form-control'}),
            'quantity_needed': forms.NumberInput(attrs={
                'class': 'form-control',
                'step': '0.001',
                'min': '0.001',
                'placeholder': 'Qty needed per unit'
            }),
        }


# Inline formset for Recipe Ingredients

RecipeIngredientFormSet = inlineformset_factory(
    Recipe,
    RecipeIngredient,
    form=RecipeIngredientForm,
    extra=2,
    can_delete=True,
    min_num=1,
    validate_min=True,
)


class FinishedProductForm(forms.Form):
    """Form for selecting the finished product (used in simplified views)"""
    finished_product = forms.ModelChoiceField(
        queryset=Item.objects.filter(is_manufacturing=True),
        widget=forms.Select(attrs={'class': 'form-control'}),
        label='Finished Product',
        help_text='The item that will be manufactured'
    )
