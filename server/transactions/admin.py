from django.contrib import admin
from .models import Transaction, TransactionItem


class TransactionItemInline(admin.TabularInline):
    model = TransactionItem
    extra = 1
    fields = ['item', 'quantity', 'txn_item_price', 'amount']
    readonly_fields = ['amount']


@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):
    list_display = ('transaction_number', 'transaction_type', 'transaction_date',
                    'party', 'total_amount', 'organization', 'created_at')
    list_filter = ('transaction_type', 'organization', 'is_deleted')
    search_fields = ('transaction_number', 'party__name')
    date_hierarchy = 'transaction_date'
    readonly_fields = ['transaction_number', 'total_amount', 'created_at', 'updated_at']
    inlines = [TransactionItemInline]

    fieldsets = (
        ('Transaction Details', {
            'fields': ('transaction_number', 'transaction_type', 'party', 'transaction_date')
        }),
        ('Financial Information', {
            'fields': ('total_amount', 'notes')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )

    def save_related(self, request, form, formsets, change):
        """Save related formsets and recalculate total"""
        super().save_related(request, form, formsets, change)
        form.instance.calculate_total()
