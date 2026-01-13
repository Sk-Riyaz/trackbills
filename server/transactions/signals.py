from django.db.models.signals import post_save, post_delete, pre_delete, pre_save
from django.dispatch import receiver
from django.db import models
from .models import Transaction, TransactionItem
import logging

logger = logging.getLogger(__name__)


# Store old values before deletion/update
_deleted_items = {}
_old_transaction_states = {}


@receiver(pre_save, sender=Transaction)
def store_transaction_before_save(sender, instance, **kwargs):
    """Store transaction state before saving to detect soft delete"""
    if instance.pk:
        try:
            old = Transaction.objects.get(pk=instance.pk)
            _old_transaction_states[instance.pk] = {
                'is_deleted': old.is_deleted,
                'total_amount': old.total_amount
            }
        except Transaction.DoesNotExist:
            pass


@receiver(pre_delete, sender=TransactionItem)
def store_item_before_delete(sender, instance, **kwargs):
    """Store transaction item data before deletion for rollback"""
    _deleted_items[instance.id] = {
        'transaction': instance.transaction,
        'item': instance.item,
        'quantity': instance.quantity,
        'transaction_type': instance.transaction.transaction_type
    }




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
    """Update party balance when transaction total changes or is soft deleted"""
    party = instance.party
    
    if created:
        # On creation, balance is already 0, so we'll update when total is calculated
        logger.info(f"Transaction {instance.transaction_number} created, balance will update on total calculation")
        return
    
    # Check if transaction was just soft deleted
    old_state = _old_transaction_states.pop(instance.pk, None)
    if old_state and not old_state['is_deleted'] and instance.is_deleted:
        # Transaction was just soft deleted, reverse the balance
        logger.info(f"Transaction {instance.transaction_number} soft deleted, reversing balance")
        if instance.transaction_type == 'PURCHASE':
            party.balance += instance.total_amount
        else:  # SALE
            party.balance -= instance.total_amount
        
        logger.info(f"Reversed {party.name} balance by ₹{instance.total_amount:.2f}. New balance: ₹{party.balance:.2f}")
        party.save(update_fields=['balance'])
        return
    
    # On update, check if total_amount changed by fetching from DB
    # We need to track the old value
    if hasattr(instance, '_old_total_amount'):
        old_amount = instance._old_total_amount
        new_amount = instance.total_amount
        
        if old_amount != new_amount:
            # Calculate the difference
            difference = new_amount - old_amount
            
            # Update party balance based on transaction type
            if instance.transaction_type == 'PURCHASE':
                # Purchase: we owe more (or less)
                party.balance -= difference
            else:  # SALE
                # Sale: they owe us more (or less)
                party.balance += difference
            
            logger.info(f"Updated {party.name} balance by {difference:+.2f} for {instance.transaction_number}. New balance: ₹{party.balance:.2f}")
            party.save(update_fields=['balance'])


@receiver(post_delete, sender=Transaction)
def update_party_balance_on_transaction_delete(sender, instance, **kwargs):
    """Reverse party balance when transaction is hard deleted"""
    party = instance.party
    
    logger.info(f"Hard deleting transaction {instance.transaction_number}, reversing balance of ₹{instance.total_amount:.2f}")
    
    # Reverse balance changes
    if instance.transaction_type == 'PURCHASE':
        party.balance += instance.total_amount
    else:  # SALE
        party.balance -= instance.total_amount
    
    logger.info(f"Reversed {party.name} balance by ₹{instance.total_amount:.2f}. New balance: ₹{party.balance:.2f}")
    party.save(update_fields=['balance'])
