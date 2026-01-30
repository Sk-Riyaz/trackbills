from django.contrib import admin
from .models import Party


@admin.register(Party)
class PartyAdmin(admin.ModelAdmin):
    list_display = ('name', 'contact_no', 'organization', 'balance', 'created_at')
    list_filter = ('organization',)
    search_fields = ['name', 'contact_no', 'email']
    readonly_fields = ['balance', 'created_at', 'updated_at']

    fieldsets = (
        ('Basic Information', {
            'fields': ('name', 'party_type', 'contact_no', 'email', 'address')
        }),
        ('Financial Information', {
            'fields': ('credit_limit', 'opening_balance', 'balance')
        }),
        ('Additional Information', {
            'fields': ('gstin', 'created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
