from django.shortcuts import render, redirect, get_object_or_404
from django.views.generic import ListView, DetailView, View
from django.urls import reverse_lazy
from django.db.models import Q
from django.contrib import messages
from .models import Recipe, RecipeIngredient
from .forms import RecipeForm, RecipeIngredientFormSet, FinishedProductForm


class RecipeListView(ListView):
    """List all recipes"""
    model = Recipe
    template_name = 'manufacturing/recipe_list.html'
    context_object_name = 'recipes'

    def get_queryset(self):
        queryset = super().get_queryset().select_related('finished_product').prefetch_related('ingredients')
        search = self.request.GET.get('search')

        if search:
            queryset = queryset.filter(
                Q(finished_product__name__icontains=search) |
                Q(name__icontains=search)
            )

        return queryset.order_by('finished_product__name', 'name')


class RecipeDetailView(DetailView):
    """View recipe details with ingredients"""
    model = Recipe
    template_name = 'manufacturing/recipe_detail.html'
    context_object_name = 'recipe'


class RecipeCreateView(View):
    """Create a new recipe with multiple ingredients"""
    template_name = 'manufacturing/recipe_form.html'

    def get(self, request):
        form = RecipeForm()
        formset = RecipeIngredientFormSet()
        return render(request, self.template_name, {
            'form': form,
            'formset': formset,
            'title': 'Create Recipe'
        })

    def post(self, request):
        form = RecipeForm(request.POST)

        if form.is_valid():
            recipe = form.save(commit=False)
            formset = RecipeIngredientFormSet(request.POST, instance=recipe)

            if formset.is_valid():
                recipe.save()
                formset.save()
                messages.success(
                    request, f'Successfully created recipe for {recipe.finished_product.name}')
                return redirect('recipe_list')
        else:
            formset = RecipeIngredientFormSet(request.POST)

        return render(request, self.template_name, {
            'form': form,
            'formset': formset,
            'title': 'Create Recipe'
        })


class RecipeUpdateView(View):
    """Update an existing recipe"""
    template_name = 'manufacturing/recipe_form.html'

    def get(self, request, pk):
        recipe = get_object_or_404(Recipe, pk=pk)
        form = RecipeForm(instance=recipe)
        formset = RecipeIngredientFormSet(instance=recipe)
        return render(request, self.template_name, {
            'form': form,
            'formset': formset,
            'recipe': recipe,
            'title': f'Edit Recipe for {recipe.finished_product.name}'
        })

    def post(self, request, pk):
        recipe = get_object_or_404(Recipe, pk=pk)
        form = RecipeForm(request.POST, instance=recipe)
        formset = RecipeIngredientFormSet(request.POST, instance=recipe)

        if form.is_valid() and formset.is_valid():
            form.save()
            formset.save()
            messages.success(
                request, f'Successfully updated recipe for {recipe.finished_product.name}')
            return redirect('recipe_list')

        return render(request, self.template_name, {
            'form': form,
            'formset': formset,
            'recipe': recipe,
            'title': f'Edit Recipe for {recipe.finished_product.name}'
        })


class ManufactureItemView(View):
    """Manufacture a product (placeholder for simplified manufacturing)"""
    template_name = 'manufacturing/manufacture_item_form.html'

    def get(self, request):
        # We might need a separate form for this or reuse a generic one
        return render(request, self.template_name, {
            'title': 'Manufacture Item'
        })

    def post(self, request):
        from .services import manufacture_item

        finished_product_id = request.POST.get('finished_product_id')
        qty_to_make = request.POST.get('qty_to_make')

        success, message = manufacture_item(finished_product_id, qty_to_make)

        if success:
            messages.success(request, message)
        else:
            messages.error(request, message)

        return redirect('recipe_list')
