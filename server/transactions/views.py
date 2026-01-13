from django.shortcuts import render, redirect, get_object_or_404
from django.views.generic import ListView, CreateView, UpdateView, DeleteView, DetailView, View
from django.urls import reverse_lazy
from django.db.models import Q
from django.utils import timezone
from .models import Transaction, TransactionItem
from .forms import TransactionItemFormSet


class TransactionListView(ListView):
    model = Transaction
    template_name = 'transactions/transaction_list.html'
    context_object_name = 'transactions'
    
    def get_queryset(self):
        queryset = super().get_queryset().filter(is_deleted=False).select_related('party')
        
        # Search functionality
        search = self.request.GET.get('search')
        transaction_type = self.request.GET.get('type')
        
        if search:
            queryset = queryset.filter(
                Q(transaction_number__icontains=search) |
                Q(party__name__icontains=search)
            )
        
        if transaction_type:
            queryset = queryset.filter(transaction_type=transaction_type)
        
        return queryset.order_by('-transaction_date')


class TransactionDetailView(DetailView):
    model = Transaction
    template_name = 'transactions/transaction_detail.html'
    context_object_name = 'transaction'
    
    def get_queryset(self):
        return super().get_queryset().filter(is_deleted=False)


class TransactionCreateUpdateView(View):
    """Handle both create and update for transactions"""
    template_name = 'transactions/transaction_form.html'
    
    def dispatch(self, request, *args, **kwargs):
        # For create view, get transaction_type from kwargs
        if 'transaction_type' in kwargs:
            self.transaction_type = kwargs.pop('transaction_type')
            self.object = None
        # For update view, get the object
        elif 'pk' in kwargs:
            self.object = get_object_or_404(Transaction, pk=kwargs['pk'], is_deleted=False)
            self.transaction_type = self.object.transaction_type
        return super().dispatch(request, *args, **kwargs)
    
    def get(self, request, *args, **kwargs):
        from .forms import TransactionForm
        
        if self.object:
            # Update view - load existing transaction
            form = TransactionForm(instance=self.object)
            items_formset = TransactionItemFormSet(instance=self.object)
        else:
            # Create view - empty forms
            form = TransactionForm()
            items_formset = TransactionItemFormSet(queryset=TransactionItem.objects.none())
        
        return render(request, self.template_name, {
            'form': form,
            'items_formset': items_formset,
            'transaction_type': self.transaction_type,
            'object': self.object,
        })
    
    def post(self, request, *args, **kwargs):
        from .forms import TransactionForm
        
        if self.object:
            form = TransactionForm(request.POST, instance=self.object)
        else:
            form = TransactionForm(request.POST)
        
        if self.object:
            items_formset = TransactionItemFormSet(request.POST, instance=self.object)
        else:
            items_formset = TransactionItemFormSet(request.POST)
        
        if form.is_valid():
            # Validate formset has at least one item
            if items_formset.is_valid():
                valid_items = [f for f in items_formset if f.cleaned_data and not f.cleaned_data.get('DELETE')]
                if not valid_items:
                    form.add_error(None, "Transaction must have at least one item.")
                    return render(request, self.template_name, {
                        'form': form,
                        'items_formset': items_formset,
                        'transaction_type': self.transaction_type,
                        'object': self.object,
                    })
                
                # Set transaction type for new transactions
                if not self.object:
                    form.instance.transaction_type = self.transaction_type
                
                transaction = form.save()
                items_formset.instance = transaction
                items_formset.save()
                transaction.calculate_total()
                
                return redirect('transaction_detail', pk=transaction.pk)
        
        return render(request, self.template_name, {
            'form': form,
            'items_formset': items_formset,
            'transaction_type': self.transaction_type,
            'object': self.object,
        })


# Make separate views for clarity
TransactionCreateView = TransactionCreateUpdateView
TransactionUpdateView = TransactionCreateUpdateView


class TransactionDeleteView(View):
    """Soft delete a transaction"""
    def post(self, request, pk):
        transaction = get_object_or_404(Transaction, pk=pk, is_deleted=False)
        
        # Soft delete
        transaction.is_deleted = True
        transaction.deleted_at = timezone.now()
        transaction.save()
        
        # The signal will handle reversing stock changes
        
        return redirect('transaction_list')


class TransactionInvoicePDFView(View):
    """Generate and download PDF invoice for a sale transaction"""
    
    def get(self, request, pk):
        from django.http import HttpResponse
        from django.template.loader import render_to_string
        from django.conf import settings
        from weasyprint import HTML
        
        transaction = get_object_or_404(Transaction, pk=pk, is_deleted=False)
        
        # Only generate invoices for sales
        if transaction.transaction_type != 'SALE':
            return HttpResponse(
                "Invoices are only available for sale transactions",
                status=400
            )
        
        # Render HTML template
        html_string = render_to_string('transactions/invoice_pdf.html', {
            'transaction': transaction,
            'items': transaction.items.all(),
            'party': transaction.party,
            'settings': settings.INVOICE_SETTINGS,
            'now': timezone.now(),
        })
        
        # Generate PDF
        html = HTML(string=html_string, base_url=request.build_absolute_uri())
        pdf = html.write_pdf()
        
        # Return as downloadable file
        response = HttpResponse(pdf, content_type='application/pdf')
        filename = f"invoice_{transaction.transaction_number}.pdf"
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        
        return response
