from django.shortcuts import render
from django.db.models import Sum, Count
from parties.models import Party
from items.models import Item
from transactions.models import Transaction
import logging
logger = logging.getLogger(__name__)

def dashboard(request):
    """Dashboard view with summary statistics"""
    
    # Count statistics
    total_parties = Party.objects.count()
    total_customers = Party.objects.count()
    total_items = Item.objects.count()
    
    # Low stock items
    low_stock_items = [p for p in Item.objects.all() if p.is_low_stock()]
    logger.info(f"Low stock items: {low_stock_items}")
    # Transaction statistics
    total_purchases = Transaction.objects.filter(
        transaction_type='PURCHASE', is_deleted=False
    ).aggregate(total=Sum('total_amount'))['total'] or 0
    
    total_sales = Transaction.objects.filter(
        transaction_type='SALE', is_deleted=False
    ).aggregate(total=Sum('total_amount'))['total'] or 0
    
    # Recent transactions
    recent_transactions = Transaction.objects.filter(is_deleted=False).select_related('party')[:5]
    
    # Parties with outstanding balance
    parties_to_receive = Party.objects.filter(balance__gt=0).order_by('-balance')[:5]
    parties_to_pay = Party.objects.filter(balance__lt=0).order_by('balance')[:5]
    
    context = {
        'total_parties': total_parties,
        'total_customers': total_customers,
        'total_items': total_items,
        'low_stock_count': len(low_stock_items),
        'low_stock_items': low_stock_items[:5],
        'total_purchases': total_purchases,
        'total_sales': total_sales,
        'recent_transactions': recent_transactions,
        'parties_to_receive': parties_to_receive,
        'parties_to_pay': parties_to_pay,
    }
    
    return render(request, 'dashboard.html', context)