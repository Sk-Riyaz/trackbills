from django.contrib import admin
from .models import Item, Batch, Category, ItemBatch


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name',)
    search_fields = ('name',)


@admin.register(Item)
class ItemAdmin(admin.ModelAdmin):
    list_display = ('name', 'code', 'organization', 'current_stock', 'is_manufacturing')
    list_filter = ('is_manufacturing', 'organization')
    search_fields = ('name', 'code')
    readonly_fields = ['current_stock', 'created_at', 'updated_at']

    fieldsets = (
        ('Basic Information', {
            'fields': ('name', 'code', 'description', 'unit', 'categories')
        }),
        ('Pricing', {
            'fields': ('purchase_price', 'sale_price')
        }),
        ('Stock Management', {
            'fields': ('current_stock', 'min_stock_qty')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    filter_horizontal = ('categories',)

    def is_low_stock(self, obj):
        return obj.is_low_stock()
    is_low_stock.boolean = True
    is_low_stock.short_description = 'Low Stock'


@admin.register(Batch)
class BatchAdmin(admin.ModelAdmin):
    list_display = ('batch_number', 'manufacturing_date',
                    'expiry_date', 'is_expired')
    list_filter = ('manufacturing_date', 'expiry_date')
    search_fields = ('batch_number',)
    readonly_fields = ('created_at', 'updated_at')

    def is_expired(self, obj):
        return obj.is_expired()
    is_expired.boolean = True
    is_expired.short_description = 'Expired'


@admin.register(ItemBatch)
class ItemBatchAdmin(admin.ModelAdmin):
    list_display = ('item', 'batch', 'current_stock', 'purchase_price', 'opening_stock')
    list_filter = ('item', 'batch')
    search_fields = ('item__name', 'batch__batch_number')
    readonly_fields = ('current_stock', 'created_at', 'updated_at')
