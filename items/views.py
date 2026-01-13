from django.shortcuts import render, redirect, get_object_or_404
from django.views.generic import ListView, CreateView, UpdateView, DeleteView, DetailView
from django.urls import reverse_lazy, reverse
from django.db.models import Q
from .models import Item, Batch
from .forms import ItemForm, BatchForm


class ItemListView(ListView):
    model = Item
    template_name = 'items/item_list.html'
    context_object_name = 'items'
    paginate_by = 20
    
    def get_queryset(self):
        queryset = super().get_queryset()
        search = self.request.GET.get('search')
        low_stock = self.request.GET.get('low_stock')
        
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search) |
                Q(code__icontains=search) |
                Q(description__icontains=search)
            )
        
        if low_stock == 'true':
            # Filter Items with low stock
            queryset = [p for p in queryset if p.is_low_stock()]
        
        return queryset


class ItemCreateView(CreateView):
    model = Item
    form_class = ItemForm
    template_name = 'items/item_form.html'
    success_url = reverse_lazy('item_list')
    
    def form_valid(self, form):
        try:
            return super().form_valid(form)
        except Exception as e:
            # Handle database integrity errors as a safety net
            from django.db import IntegrityError
            if isinstance(e, IntegrityError):
                error_message = str(e)
                if 'unique_item_name_case_insensitive' in error_message:
                    form.add_error('name', 'An item with this name already exists.')
                elif 'unique_item_code_case_insensitive' in error_message:
                    form.add_error('code', 'An item with this code already exists.')
                else:
                    form.add_error(None, 'A database error occurred. Please check your input.')
                return self.form_invalid(form)
            raise


class ItemUpdateView(UpdateView):
    model = Item
    form_class = ItemForm
    template_name = 'items/item_form.html'
    success_url = reverse_lazy('item_list')
    
    def form_valid(self, form):
        try:
            return super().form_valid(form)
        except Exception as e:
            # Handle database integrity errors as a safety net
            from django.db import IntegrityError
            if isinstance(e, IntegrityError):
                error_message = str(e)
                if 'unique_item_name_case_insensitive' in error_message:
                    form.add_error('name', 'An item with this name already exists.')
                elif 'unique_item_code_case_insensitive' in error_message:
                    form.add_error('code', 'An item with this code already exists.')
                else:
                    form.add_error(None, 'A database error occurred. Please check your input.')
                return self.form_invalid(form)
            raise


class ItemDeleteView(DeleteView):
    model = Item
    template_name = 'items/item_confirm_delete.html'
    success_url = reverse_lazy('item_list')


class ItemDetailView(DetailView):
    model = Item
    template_name = 'items/item_detail.html'
    context_object_name = 'item'
    
    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        # Get recent active transactions for this item
        context['transactions'] = self.object.transactionitem_set.filter(
            transaction__is_deleted=False
        ).select_related(
            'transaction', 'transaction__party'
        ).order_by('-transaction__transaction_date')[:20]
        return context


# Batch Management Views

class BatchListView(ListView):
    model = Batch
    template_name = 'items/batch_list.html'
    context_object_name = 'batches'
    
    def get_queryset(self):
        item_id = self.kwargs.get('item_id')
        return Batch.objects.filter(item_id=item_id)
    
    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['item'] = get_object_or_404(Item, pk=self.kwargs.get('item_id'))
        return context


class BatchCreateView(CreateView):
    model = Batch
    form_class = BatchForm
    template_name = 'items/batch_form.html'
    
    def get_form_kwargs(self):
        kwargs = super().get_form_kwargs()
        item_id = self.kwargs.get('item_id')
        kwargs['item'] = get_object_or_404(Item, pk=item_id)
        return kwargs
    
    def form_valid(self, form):
        item_id = self.kwargs.get('item_id')
        form.instance.item = get_object_or_404(Item, pk=item_id)
        return super().form_valid(form)
    
    def get_success_url(self):
        return reverse('batch_list', kwargs={'item_id': self.object.item.id})
    
    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['item'] = get_object_or_404(Item, pk=self.kwargs.get('item_id'))
        return context


class BatchUpdateView(UpdateView):
    model = Batch
    form_class = BatchForm
    template_name = 'items/batch_form.html'
    
    def get_form_kwargs(self):
        kwargs = super().get_form_kwargs()
        kwargs['item'] = self.object.item
        return kwargs
    
    def get_success_url(self):
        return reverse('batch_list', kwargs={'item_id': self.object.item.id})
    
    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['item'] = self.object.item
        return context


class BatchDetailView(DetailView):
    model = Batch
    template_name = 'items/batch_detail.html'
    context_object_name = 'batch'
    
    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        # Get recent active transactions for this batch
        context['transactions'] = self.object.transactionitem_set.filter(
            transaction__is_deleted=False
        ).select_related(
            'transaction', 'transaction__party'
        ).order_by('-transaction__transaction_date')[:10]
        return context


class BatchDeleteView(DeleteView):
    model = Batch
    template_name = 'items/batch_confirm_delete.html'
    
    def get_success_url(self):
        return reverse('batch_list', kwargs={'item_id': self.object.item.id})


# AJAX API for batch selection in transactions
from django.http import JsonResponse

def get_item_batches(request, item_id):
    """
    API endpoint to fetch batches for a item.
    Query params:
    - transaction_type: 'PURCHASE' or 'SALE' (affects ordering)
    """
    item = get_object_or_404(Item, pk=item_id)
    transaction_type = request.GET.get('transaction_type', 'SALE')
    
    # Get batches with stock
    if transaction_type == 'PURCHASE':
        # LIFO - newest first (default ordering)
        batches = item.batches.all()
    else:
        # FIFO - oldest first
        batches = item.batches.order_by('created_at')
    
    # Format batch data
    batch_data = []
    for batch in batches:
        batch_data.append({
            'id': batch.id,
            'batch_number': batch.batch_number,
            'manufacturing_date': batch.manufacturing_date.strftime('%Y-%m-%d') if batch.manufacturing_date else None,
            'expiry_date': batch.expiry_date.strftime('%Y-%m-%d') if batch.expiry_date else None,
            'current_stock': float(batch.current_stock),
            'is_expired': batch.is_expired(),
        })
    
    return JsonResponse({
        'batches': batch_data,
        'has_batches': len(batch_data) > 0
    })
