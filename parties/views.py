from django.shortcuts import render, redirect, get_object_or_404
from django.views.generic import ListView, CreateView, UpdateView, DeleteView, DetailView
from django.urls import reverse_lazy
from django.db.models import Q
from .models import Party
from .forms import PartyForm


class PartyListView(ListView):
    model = Party
    template_name = 'parties/party_list.html'
    context_object_name = 'parties'
    paginate_by = 20
    
    def get_queryset(self):
        queryset = super().get_queryset()
        search = self.request.GET.get('search')
        
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search) |
                Q(contact_no__icontains=search) |
                Q(email__icontains=search)
            )
        
        return queryset


class PartyCreateView(CreateView):
    model = Party
    form_class = PartyForm
    template_name = 'parties/party_form.html'
    success_url = reverse_lazy('party_list')


class PartyUpdateView(UpdateView):
    model = Party
    form_class = PartyForm
    template_name = 'parties/party_form.html'
    success_url = reverse_lazy('party_list')


class PartyDeleteView(DeleteView):
    model = Party
    template_name = 'parties/party_confirm_delete.html'
    success_url = reverse_lazy('party_list')


class PartyDetailView(DetailView):
    model = Party
    template_name = 'parties/party_detail.html'
    context_object_name = 'party'
    
    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        party = self.get_object()
        context['transactions'] = party.transactions.filter(is_deleted=False).order_by('-transaction_date')[:10]  # Last 10 active transactions
        return context
