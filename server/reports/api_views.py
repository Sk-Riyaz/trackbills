from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Sum, F
from django.db.models.functions import TruncDate
from transactions.models import Transaction, TransactionItem
from items.models import ItemBatch
import logging

logger = logging.getLogger(__name__)

class ReportViewSet(viewsets.ViewSet):
    """
    ViewSet for generating financial reports.
    """
    
    @action(detail=False, methods=['get'], url_path='profit-loss')
    def profit_loss(self, request):
        """
        Get Profit and Loss report for a specific date range.
        Query params: start_date (YYYY-MM-DD), end_date (YYYY-MM-DD)
        """
        start_date_str = request.query_params.get('start_date')
        end_date_str = request.query_params.get('end_date')

        # Base filter for transactions
        queryset = Transaction.objects.filter(is_deleted=False)

        if start_date_str:
            queryset = queryset.filter(transaction_date__date__gte=start_date_str)
        if end_date_str:
            queryset = queryset.filter(transaction_date__date__lte=end_date_str)

        # 1. Overall Totals
        sales_total = queryset.filter(transaction_type='SALE').aggregate(total=Sum('total_amount'))['total'] or 0
        purchases_total = queryset.filter(transaction_type='PURCHASE').aggregate(total=Sum('total_amount'))['total'] or 0
        
        gross_profit = sales_total - purchases_total

        # 2. Daily Timeline Breakdown
        daily_sales = queryset.filter(transaction_type='SALE') \
            .annotate(date=TruncDate('transaction_date')) \
            .values('date') \
            .annotate(amount=Sum('total_amount')) \
            .order_by('date')

        daily_purchases = queryset.filter(transaction_type='PURCHASE') \
            .annotate(date=TruncDate('transaction_date')) \
            .values('date') \
            .annotate(amount=Sum('total_amount')) \
            .order_by('date')

        # Merge sales and purchases into a single timeline
        timeline_map = {}
        for entry in daily_sales:
            d_str = entry['date'].strftime('%Y-%m-%d')
            timeline_map.setdefault(d_str, {'sales': 0, 'purchases': 0})
            timeline_map[d_str]['sales'] = float(entry['amount'] or 0)

        for entry in daily_purchases:
            d_str = entry['date'].strftime('%Y-%m-%d')
            timeline_map.setdefault(d_str, {'sales': 0, 'purchases': 0})
            timeline_map[d_str]['purchases'] = float(entry['amount'] or 0)

        timeline = [
            {
                'date': date,
                'sales': data['sales'],
                'purchases': data['purchases'],
                'profit': data['sales'] - data['purchases']
            }
            for date, data in sorted(timeline_map.items())
        ]

        # 3. Top Parties Breakdown
        top_customers = queryset.filter(transaction_type='SALE') \
            .values('party__name') \
            .annotate(total=Sum('total_amount')) \
            .order_by('-total')[:5]

        top_suppliers = queryset.filter(transaction_type='PURCHASE') \
            .values('party__name') \
            .annotate(total=Sum('total_amount')) \
            .order_by('-total')[:5]

        return Response({
            'start_date': start_date_str,
            'end_date': end_date_str,
            'summary': {
                'total_sales': sales_total,
                'total_purchases': purchases_total,
                'gross_profit': gross_profit,
                'net_profit': gross_profit
            },
            'timeline': timeline,
            'by_party': {
                'customers': list(top_customers),
                'suppliers': list(top_suppliers)
            }
        })

    @action(detail=False, methods=['get'], url_path='profit-loss-by-item')
    def profit_loss_by_item(self, request):
        """
        Get Item-wise Profit and Loss report.
        """
        start_date_str = request.query_params.get('start_date')
        end_date_str = request.query_params.get('end_date')
        
        # Filter for SALE items only, not deleted
        items_query = TransactionItem.objects.filter(
            transaction__transaction_type='SALE',
            transaction__is_deleted=False
        ).select_related('item', 'batch')
        
        if start_date_str:
            items_query = items_query.filter(transaction__transaction_date__date__gte=start_date_str)
        if end_date_str:
            items_query = items_query.filter(transaction__transaction_date__date__lte=end_date_str)
            
        # Fetch ItemBatch prices for accurate costing
        batch_ids = set(item.batch_id for item in items_query if item.batch_id)
        batch_costs = {} # (batch_id, item_id) -> cost
        if batch_ids:
            item_batches = ItemBatch.objects.filter(batch_id__in=batch_ids)
            for ib in item_batches:
                batch_costs[(ib.batch_id, ib.item_id)] = ib.purchase_price

        report_data = {}
        
        for txn_item in items_query:
            item_id = txn_item.item.id
            if item_id not in report_data:
                report_data[item_id] = {
                    'item_id': item_id,
                    'item_name': txn_item.item.name,
                    'quantity_sold': 0,
                    'total_sales': 0,
                    'total_cost': 0
                }
            
            qty = txn_item.quantity
            revenue = txn_item.amount
            
            # Cost calculation priority: 
            # 1. Specific Batch Price (if batch exists and tracked)
            # 2. Item Average Cost
            # 3. Item Default Purchase Price
            cost_rate = 0
            if txn_item.batch_id and (txn_item.batch_id, item_id) in batch_costs:
                 cost_rate = batch_costs[(txn_item.batch_id, item_id)]
            else:
                 cost_rate = txn_item.item.average_cost if txn_item.item.average_cost > 0 else txn_item.item.purchase_price
                 
            cost = qty * (cost_rate or 0)
            
            report_data[item_id]['quantity_sold'] += float(qty)
            report_data[item_id]['total_sales'] += float(revenue)
            report_data[item_id]['total_cost'] += float(cost)
            
        # Calculate profit for each
        results = []
        for item in report_data.values():
            profit = item['total_sales'] - item['total_cost']
            margin = (profit / item['total_sales'] * 100) if item['total_sales'] > 0 else 0
            
            results.append({
                **item,
                'gross_profit': profit,
                'margin_percentage': round(margin, 2)
            })
            
        # Sort by profit desc
        results.sort(key=lambda x: x['gross_profit'], reverse=True)
        
        return Response(results)
