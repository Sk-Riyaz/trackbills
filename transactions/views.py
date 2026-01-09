from django.shortcuts import render, redirect, get_object_or_404
from django.views.generic import ListView, DetailView, DeleteView
from django.views import View
from django.urls import reverse_lazy
from django.db.models import Q, Sum
from .models import Transaction, TransactionItem
from .forms import TransactionForm, TransactionItemFormSet


class TransactionListView(ListView):
    model = Transaction
    template_name = 'transactions/transaction_list.html'
    context_object_name = 'transactions'
    paginate_by = 20
    
    def get_queryset(self):
        queryset = super().get_queryset()
        transaction_type = self.request.GET.get('type')
        search = self.request.GET.get('search')
        
        if transaction_type:
            queryset = queryset.filter(transaction_type=transaction_type)
        
        if search:
            queryset = queryset.filter(
                Q(transaction_number__icontains=search) |
                Q(party__name__icontains=search)
            )
        
        return queryset


class TransactionCreateView(View):
    template_name = 'transactions/transaction_form.html'
    
    def get(self, request, transaction_type):
        form = TransactionForm(transaction_type=transaction_type)
        form.initial['transaction_type'] = transaction_type
        formset = TransactionItemFormSet()
        
        return render(request, self.template_name, {
            'form': form,
            'formset': formset,
            'transaction_type': transaction_type,
            'title': 'Purchase' if transaction_type == 'PURCHASE' else 'Sale'
        })
    
    def post(self, request, transaction_type):
        form = TransactionForm(request.POST, transaction_type=transaction_type)
        
        if form.is_valid():
            transaction = form.save(commit=False)
            transaction.transaction_type = transaction_type
            transaction.save()
            
            formset = TransactionItemFormSet(request.POST, instance=transaction)
            if formset.is_valid():
                formset.save()
                transaction.calculate_total()
                return redirect('transaction_detail', pk=transaction.pk)
        else:
            formset = TransactionItemFormSet(request.POST)
        
        return render(request, self.template_name, {
            'form': form,
            'formset': formset,
            'transaction_type': transaction_type,
            'title': 'Purchase' if transaction_type == 'PURCHASE' else 'Sale'
        })


class TransactionDetailView(DetailView):
    model = Transaction
    template_name = 'transactions/transaction_detail.html'
    context_object_name = 'transaction'


class TransactionDeleteView(DeleteView):
    model = Transaction
    template_name = 'transactions/transaction_confirm_delete.html'
    success_url = reverse_lazy('transaction_list')
