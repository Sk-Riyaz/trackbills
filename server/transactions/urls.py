from django.urls import path
from . import views

urlpatterns = [
    path('', views.TransactionListView.as_view(), name='transaction_list'),
    path('purchase/add/', views.TransactionCreateView.as_view(),
         {'transaction_type': 'PURCHASE'}, name='purchase_add'),
    path('sale/add/', views.TransactionCreateView.as_view(),
         {'transaction_type': 'SALE'}, name='sale_add'),
    path('<int:pk>/edit/', views.TransactionUpdateView.as_view(), name='transaction_edit'),
    path('<int:pk>/', views.TransactionDetailView.as_view(), name='transaction_detail'),
    path('<int:pk>/delete/', views.TransactionDeleteView.as_view(), name='transaction_delete'),
    path('<int:pk>/invoice/', views.TransactionInvoicePDFView.as_view(), name='transaction_invoice'),
]
