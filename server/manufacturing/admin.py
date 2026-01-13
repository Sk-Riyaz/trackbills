from django.contrib import admin
# from .models import BillOfMaterials, BOMLineItem, ProductionOrder, StockLedger


# class BOMLineItemInline(admin.TabularInline):
#     model = BOMLineItem
#     extra = 1
#     fields = ['raw_material', 'quantity', 'notes']


# @admin.register(BillOfMaterials)
# class BillOfMaterialsAdmin(admin.ModelAdmin):
#     list_display = ['finished_product', 'is_active', 'overhead_cost', 'created_at']
#     list_filter = ['is_active', 'created_at']
#     search_fields = ['finished_product__name', 'description']
#     inlines = [BOMLineItemInline]
#     readonly_fields = ['created_at', 'updated_at']


# @admin.register(ProductionOrder)
# class ProductionOrderAdmin(admin.ModelAdmin):
#     list_display = ['order_number', 'finished_product', 'quantity_to_produce', 'status', 'production_date', 'total_cost']
#     list_filter = ['status', 'production_date']
#     search_fields = ['order_number', 'finished_product__name']
#     readonly_fields = ['order_number', 'created_at', 'updated_at']
#     fieldsets = (
#         (None, {
#             'fields': ('order_number', 'finished_product', 'quantity_to_produce', 'quantity_produced', 'status')
#         }),
#         ('Dates', {
#             'fields': ('production_date', 'created_at', 'updated_at')
#         }),
#         ('Cost & Notes', {
#             'fields': ('total_cost', 'notes')
#         }),
#     )


# @admin.register(StockLedger)
# class StockLedgerAdmin(admin.ModelAdmin):
#     list_display = ['date', 'item', 'transaction_type', 'quantity', 'production_order', 'transaction']
#     list_filter = ['transaction_type', 'date']
#     search_fields = ['item__name', 'notes']
#     readonly_fields = ['date']
#     date_hierarchy = 'date'
