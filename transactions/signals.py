from django.db.models.signals import post_save, post_delete, pre_delete
from django.dispatch import receiver
from django.db import models
from .models import Transaction, TransactionItem


# Store old values before deletion for rollback
_deleted_items = {}


@receiver(pre_delete, sender=TransactionItem)
def store_item_before_delete(sender, instance, **kwargs):
    """Store transaction item data before deletion for rollback"""
    _deleted_items[instance.id] = {
        'transaction': instance.transaction,
        'item': instance.item,
        'quantity': instance.quantity,
        'transaction_type': instance.transaction.transaction_type
    }


@receiver(post_save, sender=TransactionItem)
def update_stock_and_balance_on_save(sender, instance, created, **kwargs):
    """Update item stock and party balance when transaction item is saved"""
    if created:
        item = instance.item
        transaction = instance.transaction
        party = transaction.party
        
        # Update item stock
        if transaction.transaction_type == 'PURCHASE':
            # Purchase increases stock
            item.current_stock += instance.quantity
        else:  # SALE
            # Sale decreases stock
            item.current_stock -= instance.quantity
        
        item.save(update_fields=['current_stock'])
        
        # Update party balance (only once per transaction via signal on total update)
        # We'll handle this after all items are added
        transaction.calculate_total()


@receiver(post_delete, sender=TransactionItem)
def update_stock_and_balance_on_delete(sender, instance, **kwargs):
    """Reverse stock and balance changes when transaction item is deleted"""
    # Get stored data
    item_data = _deleted_items.pop(instance.id, None)
    if not item_data:
        return
    
    item = item_data['item']
    transaction = item_data['transaction']
    quantity = item_data['quantity']
    transaction_type = item_data['transaction_type']
    
    # Reverse stock changes
    if transaction_type == 'PURCHASE':
        # Reverse purchase: decrease stock
        item.current_stock -= quantity
    else:  # SALE
        # Reverse sale: increase stock
        item.current_stock += quantity
    
    item.save(update_fields=['current_stock'])
    
    # Recalculate transaction total
    if transaction.id:  # Make sure transaction still exists
        transaction.calculate_total()


@receiver(post_save, sender=Transaction)
def update_party_balance_on_transaction_save(sender, instance, created, **kwargs):
    """Update party balance when transaction total changes"""
    if not created:
        # Only update balance when total_amount changes
        # On creation, balance will be 0 initially
        return
    
    party = instance.party
    
    # Update party balance
    if instance.transaction_type == 'PURCHASE':
        # Purchase from supplier: we owe them money (negative balance = To Pay)
        party.balance -= instance.total_amount
    else:  # SALE
        # Sale to customer: they owe us money (positive balance = To Receive)
        party.balance += instance.total_amount
    
    party.save(update_fields=['balance'])


@receiver(post_delete, sender=Transaction)
def update_party_balance_on_transaction_delete(sender, instance, **kwargs):
    """Reverse party balance when transaction is deleted"""
    party = instance.party
    
    # Reverse balance changes
    if instance.transaction_type == 'PURCHASE':
        party.balance += instance.total_amount
    else:  # SALE
        party.balance -= instance.total_amount
    
    party.save(update_fields=['balance'])
