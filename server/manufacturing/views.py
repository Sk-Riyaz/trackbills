from django.shortcuts import render, redirect, get_object_or_404
from django.views.generic import ListView, DetailView, View
from django.urls import reverse_lazy
from django.db.models import Q
from .models import BillOfMaterials, ProductionOrder, StockLedger
from .forms import BillOfMaterialsForm, BOMLineItemFormSet, ProductionOrderForm


class BOMListView(ListView):
    """List all Bills of Materials"""
    model = BillOfMaterials
    template_name = 'manufacturing/bom_list.html'
    context_object_name = 'boms'
    
    def get_queryset(self):
        queryset = super().get_queryset().select_related('finished_product')
        search = self.request.GET.get('search')
        status = self.request.GET.get('status')
        
        if search:
            queryset = queryset.filter(
                Q(finished_product__name__icontains=search) |
                Q(description__icontains=search)
            )
        
        if status == 'active':
            queryset = queryset.filter(is_active=True)
        elif status == 'inactive':
            queryset = queryset.filter(is_active=False)
        
        return queryset


class BOMDetailView(DetailView):
    """View BOM details with ingredients and cost calculation"""
    model = BillOfMaterials
    template_name = 'manufacturing/bom_detail.html'
    context_object_name = 'bom'
    
    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        bom = self.get_object()
        
        # Calculate cost for different quantities
        context['cost_per_unit'] = bom.calculate_cost(1)
        context['cost_per_10'] = bom.calculate_cost(10)
        context['cost_per_100'] = bom.calculate_cost(100)
        
        return context


class BOMCreateView(View):
    """Create a new BOM with ingredients"""
    template_name = 'manufacturing/bom_form.html'
    
    def get(self, request):
        form = BillOfMaterialsForm()
        formset = BOMLineItemFormSet()
        return render(request, self.template_name, {
            'form': form,
            'formset': formset,
            'title': 'Create Bill of Materials'
        })
    
    def post(self, request):
        form = BillOfMaterialsForm(request.POST)
        
        if form.is_valid():
            bom = form.save()
            formset = BOMLineItemFormSet(request.POST, instance=bom)
            
            if formset.is_valid():
                formset.save()
                return redirect('bom_detail', pk=bom.pk)
        else:
            formset = BOMLineItemFormSet(request.POST)
        
        return render(request, self.template_name, {
            'form': form,
            'formset': formset,
            'title': 'Create Bill of Materials'
        })


class BOMUpdateView(View):
    """Update an existing BOM"""
    template_name = 'manufacturing/bom_form.html'
    
    def get(self, request, pk):
        bom = get_object_or_404(BillOfMaterials, pk=pk)
        form = BillOfMaterialsForm(instance=bom)
        formset = BOMLineItemFormSet(instance=bom)
        return render(request, self.template_name, {
            'form': form,
            'formset': formset,
            'bom': bom,
            'title': f'Edit BOM for {bom.finished_product.name}'
        })
    
    def post(self, request, pk):
        bom = get_object_or_404(BillOfMaterials, pk=pk)
        form = BillOfMaterialsForm(request.POST, instance=bom)
        formset = BOMLineItemFormSet(request.POST, instance=bom)
        
        if form.is_valid() and formset.is_valid():
            form.save()
            formset.save()
            return redirect('bom_detail', pk=bom.pk)
        
        return render(request, self.template_name, {
            'form': form,
            'formset': formset,
            'bom': bom,
            'title': f'Edit BOM for {bom.finished_product.name}'
        })


# Production Order Views
class ProductionOrderListView(ListView):
    """List all production orders"""
    model = ProductionOrder
    template_name = 'manufacturing/production_order_list.html'
    context_object_name = 'orders'
    
    def get_queryset(self):
        queryset = super().get_queryset().select_related('finished_product')
        status = self.request.GET.get('status')
        search = self.request.GET.get('search')
        
        if status:
            queryset = queryset.filter(status=status)
        
        if search:
            queryset = queryset.filter(
                Q(order_number__icontains=search) |
                Q(finished_product__name__icontains=search)
            )
        
        return queryset


class ProductionOrderDetailView(DetailView):
    """View production order details"""
    model = ProductionOrder
    template_name = 'manufacturing/production_order_detail.html'
    context_object_name = 'order'
    
    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        order = self.get_object()
        
        # Get BOM if exists
        try:
            context['bom'] = order.finished_product.bom
        except:
            context['bom'] = None
        
        # Get ledger entries for this order
        context['ledger_entries'] = StockLedger.objects.filter(
            production_order=order
        ).select_related('item')
        
        return context


class ProductionOrderCreateView(View):
    """Create a new production order"""
    template_name = 'manufacturing/production_order_form.html'
    
    def get(self, request):
        form = ProductionOrderForm()
        return render(request, self.template_name, {
            'form': form,
            'title': 'Create Production Order'
        })
    
    def post(self, request):
        form = ProductionOrderForm(request.POST)
        
        if form.is_valid():
            order = form.save()
            return redirect('production_order_detail', pk=order.pk)
        
        return render(request, self.template_name, {
            'form': form,
            'title': 'Create Production Order'
        })


class ProductionOrderProcessView(View):
    """Process/execute a production order"""
    
    def post(self, request, pk):
        from .services import process_production_order
        from django.contrib import messages
        
        order = get_object_or_404(ProductionOrder, pk=pk)
        
        # Process the order
        success, message, cost = process_production_order(order)
        
        if success:
            messages.success(request, message)
        else:
            messages.error(request, message)
        
        return redirect('production_order_detail', pk=order.pk)
