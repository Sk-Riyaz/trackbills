from django.shortcuts import render, redirect, get_object_or_404
from django.views.generic import ListView, DetailView, DeleteView
from django.views import View
from django.urls import reverse_lazy
from django.db.models import Q, Sum
from .models import Transaction, TransactionItem
from .forms import TransactionForm, TransactionItemFormSet
import logging

logger = logging.getLogger(__name__)


class TransactionListView(ListView):
    model = Transaction
    template_name = 'transactions/transaction_list.html'
    context_object_name = 'transactions'
    paginate_by = 20
    
    def get_queryset(self):
        queryset = super().get_queryset().filter(is_deleted=False)
        transaction_type = self.request.GET.get('transaction_type')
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
        logger.info(f"GET request for {transaction_type} transaction form")
        
        form = TransactionForm(transaction_type=transaction_type)
        form.initial['transaction_type'] = transaction_type
        formset = TransactionItemFormSet()
        
        logger.debug(f"Form and formset initialized for {transaction_type}")
        
        return render(request, self.template_name, {
            'form': form,
            'formset': formset,
            'transaction_type': transaction_type,
            'title': 'Purchase' if transaction_type == 'PURCHASE' else 'Sale'
        })
    
    def post(self, request, transaction_type):
        logger.info(f"POST request for {transaction_type} transaction form")
        logger.debug(f"POST data: {request.POST}")
        
        form = TransactionForm(request.POST, transaction_type=transaction_type)
        
        if form.is_valid():
            logger.info(f"Transaction form is valid for {transaction_type}")
            transaction = form.save(commit=False)
            transaction.transaction_type = transaction_type
            transaction.save()
            logger.info(f"Transaction created: ID={transaction.pk}, Type={transaction_type}, Party={transaction.party}")
            
            formset = TransactionItemFormSet(request.POST, instance=transaction)
            if formset.is_valid():
                # Check if there's at least one item (excluding deleted forms)
                has_items = any(
                    form.cleaned_data and not form.cleaned_data.get('DELETE')
                    for form in formset
                )
                
                if not has_items:
                    logger.error("No items in transaction, deleting transaction")
                    transaction.deleted()
                    formset.non_form_errors().append("Transaction must have at least one item.")
                    return render(request, self.template_name, {
                        'form': form,
                        'formset': formset,
                        'transaction_type': transaction_type,
                        'title': 'Purchase' if transaction_type == 'PURCHASE' else 'Sale'
                    })
                
                logger.info(f"Transaction items formset is valid, saving items")
                formset.save()
                transaction.calculate_total()
                logger.info(f"Transaction total calculated: ₹{transaction.total_amount}, redirecting to detail view")
                return redirect('transaction_detail', pk=transaction.pk)
            else:
                logger.error(f"Transaction items formset validation failed: {formset.errors}")
        else:
            logger.error(f"Transaction form validation failed: {form.errors}")
            formset = TransactionItemFormSet(request.POST)
        
        logger.warning(f"Rendering form with errors for {transaction_type}")
        return render(request, self.template_name, {
            'form': form,
            'formset': formset,
            'transaction_type': transaction_type,
            'title': 'Purchase' if transaction_type == 'PURCHASE' else 'Sale'
        })


class TransactionUpdateView(View):
    template_name = 'transactions/transaction_form.html'
    
    def get(self, request, pk):
        transaction = get_object_or_404(Transaction, pk=pk)
        logger.info(f"GET request for editing transaction {transaction.transaction_number}")
        
        form = TransactionForm(instance=transaction, transaction_type=transaction.transaction_type)
        formset = TransactionItemFormSet(instance=transaction)
        
        return render(request, self.template_name, {
            'form': form,
            'formset': formset,
            'transaction': transaction,
            'transaction_type': transaction.transaction_type,
            'title': f"Edit {transaction.get_transaction_type_display()}",
            'is_edit': True
        })
    
    def post(self, request, pk):
        transaction = get_object_or_404(Transaction, pk=pk)
        logger.info(f"POST request for editing transaction {transaction.transaction_number}")
        logger.debug(f"POST data: {request.POST}")
        
        form = TransactionForm(request.POST, instance=transaction, transaction_type=transaction.transaction_type)
        
        if form.is_valid():
            logger.info(f"Transaction form is valid")
            transaction = form.save()
            logger.info(f"Transaction updated: ID={transaction.pk}, Party={transaction.party}")
            
            formset = TransactionItemFormSet(request.POST, instance=transaction)
            if formset.is_valid():
                logger.info(f"Transaction items formset is valid, saving items")
                formset.save()
                transaction.calculate_total()
                logger.info(f"Transaction total recalculated: ₹{transaction.total_amount}")
                return redirect('transaction_detail', pk=transaction.pk)
            else:
                logger.error(f"Transaction items formset validation failed: {formset.errors}")
        else:
            logger.error(f"Transaction form validation failed: {form.errors}")
            formset = TransactionItemFormSet(request.POST, instance=transaction)
        
        logger.warning(f"Rendering form with errors for transaction {transaction.transaction_number}")
        return render(request, self.template_name, {
            'form': form,
            'formset': formset,
            'transaction': transaction,
            'transaction_type': transaction.transaction_type,
            'title': f"Edit {transaction.get_transaction_type_display()}",
            'is_edit': True
        })


class TransactionDetailView(DetailView):
    model = Transaction
    template_name = 'transactions/transaction_detail.html'
    context_object_name = 'transaction'


class TransactionDeleteView(View):
    """Soft delete a transaction"""
    
    def post(self, request, pk):
        transaction = get_object_or_404(Transaction, pk=pk, is_deleted=False)
        logger.info(f"Soft deleting transaction {transaction.transaction_number}")
        
        # Mark as deleted
        from django.utils import timezone
        transaction.is_deleted = True
        transaction.deleted_at = timezone.now()
        transaction.save(update_fields=['is_deleted', 'deleted_at'])
        
        logger.info(f"Transaction {transaction.transaction_number} marked as deleted")
        return redirect('transaction_list')
