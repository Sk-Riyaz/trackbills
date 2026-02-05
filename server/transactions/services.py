"""
Transaction Services
Handles business logic for transaction creation, updates, and stock management.
"""
import logging
from typing import List, Dict, Optional
from decimal import Decimal
from django.db import transaction
from django.utils import timezone

from .models import Transaction, TransactionItem
from items.models import Item, Batch, ItemBatch

logger = logging.getLogger(__name__)


class TransactionService:
    """Service for managing transactions and their stock implications"""

    @staticmethod
    def create_transaction(
        party,
        transaction_type: str,
        items_data: List[Dict],
        transaction_date=None,
        notes: str = "",
        shipping_charges: Decimal = 0,
        txn_discount: Decimal = 0,
        paid_amount: Decimal = 0,
    ) -> Transaction:
        """
        Create a new transaction with items and update stock accordingly.

        Args:
            party: Party instance
            transaction_type: 'PURCHASE' or 'SALE'
            items_data: List of dicts with item details
            transaction_date: Optional transaction date
            notes: Optional notes
            shipping_charges: Shipping charges amount
            txn_discount: Transaction-level discount
            paid_amount: Amount paid/received

        Returns:
            Created Transaction instance
        """
        logger.info(f"Starting {transaction_type} transaction creation for party {party.id}")
        logger.debug(f"Transaction data: notes={notes}, items_count={len(items_data)}")

        # Create transaction header
        txn_data = {
            'party': party,
            'transaction_type': transaction_type,
            'notes': notes,
            'shipping_charges': shipping_charges,
            'txn_discount': txn_discount,
            'paid_amount': paid_amount,
        }

        # Only add transaction_date if explicitly provided
        if transaction_date is not None:
            txn_data['transaction_date'] = transaction_date

        txn = Transaction.objects.create(**txn_data)

        # Create transaction items and update stock
        for item_data in items_data:
            batch_details = item_data.pop('batch_details', [])
            batch_number = item_data.pop('batch_number', None)

            if batch_details:
                # Multiple batch splits for this item
                TransactionService._create_batch_splits(
                    txn, item_data, batch_details
                )
            else:
                # Single item/batch
                TransactionService._create_single_item(
                    txn, item_data, batch_number
                )

        # Calculate and update total
        txn.calculate_total()

        balance = txn.total_amount - paid_amount

        # Update party balance (created transaction adds full amount)
        TransactionService._update_party_balance(txn.party, balance, txn.transaction_type)

        logger.info(f"Created transaction {txn.transaction_number} with {txn.items.count()} items")
        return txn

    @staticmethod
    def _create_batch_splits(
        txn: Transaction,
        item_data: Dict,
        batch_details: List[Dict]
    ):
        """Create multiple TransactionItems for batch splits"""
        for detail in batch_details:
            batch_id = detail.get('batch')
            qty = detail.get('quantity')

            batch_obj = Batch.objects.get(id=batch_id) if isinstance(batch_id, int) else batch_id

            txn_item = TransactionItem.objects.create(
                transaction=txn,
                item=item_data['item'],
                batch=batch_obj,
                quantity=qty,
                txn_item_price=item_data['txn_item_price'],
                txn_item_discount=item_data.get('txn_item_discount', 0),
            )

            # Update stock
            TransactionService._apply_stock_change(
                txn_item,
                quantity_change=qty,
                is_new=True
            )

    @staticmethod
    def _create_single_item(
        txn: Transaction,
        item_data: Dict,
        batch_number: Optional[str] = None
    ):
        """Create a single TransactionItem"""
        batch = None
        if batch_number:
            batch, _ = Batch.objects.get_or_create(batch_number=batch_number)

        txn_item = TransactionItem.objects.create(
            transaction=txn,
            item=item_data['item'],
            batch=batch,
            quantity=item_data['quantity'],
            txn_item_price=item_data['txn_item_price'],
            txn_item_discount=item_data.get('txn_item_discount', 0),
        )

        # Update stock
        TransactionService._apply_stock_change(
            txn_item,
            quantity_change=item_data['quantity'],
            is_new=True
        )

    @staticmethod
    def update_transaction_items(
        txn: Transaction,
        items_data: List[Dict],
    ):
        """
        Update transaction items with differential stock changes.

        This method:
        1. Updates existing items (applies differential stock changes)
        2. Deletes removed items (reverses their stock)
        3. Creates new items (applies their stock)
        """
        logger.info(f"Updating transaction {txn.transaction_number} items")
        logger.debug(f"Update payload items count: {len(items_data)}")

        # Build map of new items
        new_items_map = TransactionService._build_items_map(txn, items_data)

        # Get existing items
        existing_items = list(txn.items.all())
        existing_items_map = {
            (item.item.id, item.batch.id if item.batch else None): item
            for item in existing_items
        }

        existing_keys = set(existing_items_map.keys())
        new_keys = set(new_items_map.keys())

        keys_to_update = existing_keys & new_keys
        keys_to_delete = existing_keys - new_keys
        keys_to_create = new_keys - existing_keys

        # Update existing items with differential changes
        for key in keys_to_update:
            old_item = existing_items_map[key]
            new_data = new_items_map[key]
            TransactionService._update_item(old_item, new_data, txn)

        # Delete removed items
        for key in keys_to_delete:
            old_item = existing_items_map[key]
            TransactionService._delete_item(old_item)

        # Create new items
        for key in keys_to_create:
            new_data = new_items_map[key]
            TransactionService._create_item_from_data(txn, new_data)

        # Recalculate transaction total
        txn.calculate_total()

        logger.info(f"Updated transaction {txn.transaction_number}: "
                    f"{len(keys_to_update)} updated, {len(keys_to_delete)} deleted, "
                    f"{len(keys_to_create)} created")

    @staticmethod
    def _build_items_map(txn: Transaction, items_data: List[Dict]) -> Dict:
        """Build a map of items for easier comparison"""
        items_map = {}

        for item_data in items_data:
            batch_details_data = item_data.get('batch_details', [])

            if batch_details_data:
                # Handle batch splits
                for detail in batch_details_data:
                    batch_id = detail.get('batch')
                    qty = detail.get('quantity')

                    if isinstance(batch_id, int):
                        batch_obj = Batch.objects.get(id=batch_id)
                        key = (item_data['item'].id, batch_obj.id)
                    else:
                        key = (item_data['item'].id, batch_id.id if batch_id else None)

                    items_map[key] = {
                        'item': item_data['item'],
                        'batch': batch_obj if isinstance(batch_id, int) else batch_id,
                        'quantity': qty,
                        'txn_item_price': item_data['txn_item_price'],
                        'txn_item_discount': item_data.get('txn_item_discount', 0),
                    }
            else:
                # Regular single item
                batch_num = item_data.get('batch_number')
                batch_id = None
                batch = None

                if batch_num:
                    batch, _ = Batch.objects.get_or_create(batch_number=batch_num)
                    batch_id = batch.id

                key = (item_data['item'].id, batch_id)
                items_map[key] = {
                    'item': item_data['item'],
                    'batch': batch,
                    'quantity': item_data['quantity'],
                    'txn_item_price': item_data['txn_item_price'],
                    'txn_item_discount': item_data.get('txn_item_discount', 0),
                }

        return items_map

    @staticmethod
    def _update_item(old_item: TransactionItem, new_data: Dict, txn: Transaction):
        """Update an existing transaction item with differential stock change"""
        old_quantity = old_item.quantity
        new_quantity = new_data['quantity']

        # Calculate differential stock change
        quantity_diff = new_quantity - old_quantity

        # Update the item fields (without triggering stock updates)
        old_item.quantity = new_quantity
        old_item.txn_item_price = new_data['txn_item_price']
        old_item.txn_item_discount = new_data.get('txn_item_discount', 0)
        old_item.amount = (old_item.quantity * old_item.txn_item_price) - old_item.txn_item_discount
        old_item.save(update_fields=['quantity', 'txn_item_price', 'txn_item_discount', 'amount'])

        # Apply differential stock change if quantity changed
        if quantity_diff != 0:
            TransactionService._apply_stock_change(
                old_item,
                quantity_change=quantity_diff,
                is_new=False
            )

    @staticmethod
    def _update_item_batch_only(old_item: TransactionItem, new_data: Dict, txn: Transaction):
        """
        Update an item's batch without changing item-level stock.
        Only updates batch-level stock (removes from old batch, adds to new batch).
        Used when batch changes but item and quantity remain the same.
        """
        old_batch = old_item.batch
        new_batch = new_data.get('batch')
        quantity = old_item.quantity

        # Reverse stock from old batch (if exists)
        if old_batch:
            # Determine stock direction
            if old_item.transaction.transaction_type == 'PURCHASE':
                stock_change = -quantity  # Reverse the increase
            else:  # SALE
                stock_change = quantity  # Reverse the decrease

            item_batch, _ = ItemBatch.objects.get_or_create(
                item=old_item.item,
                batch=old_batch
            )
            item_batch.current_stock += stock_change
            item_batch.save(update_fields=['current_stock'])

        # Apply stock to new batch (if exists)
        if new_batch:
            # Determine stock direction
            if old_item.transaction.transaction_type == 'PURCHASE':
                stock_change = quantity  # Increase stock
            else:  # SALE
                stock_change = -quantity  # Decrease stock

            item_batch, created = ItemBatch.objects.get_or_create(
                item=old_item.item,
                batch=new_batch
            )

            # Update purchase price for purchases
            if old_item.transaction.transaction_type == 'PURCHASE':
                item_batch.purchase_price = new_data['txn_item_price']

            item_batch.current_stock += stock_change
            item_batch.save(
                update_fields=['current_stock', 'purchase_price']
                if old_item.transaction.transaction_type == 'PURCHASE'
                else ['current_stock']
            )

        # Update the transaction item record (batch reference and prices)
        old_item.batch = new_batch
        old_item.txn_item_price = new_data['txn_item_price']
        old_item.txn_item_discount = new_data.get('txn_item_discount', 0)
        old_item.amount = (old_item.quantity * old_item.txn_item_price) - old_item.txn_item_discount
        old_item.save(update_fields=['batch', 'txn_item_price', 'txn_item_discount', 'amount'])

        logger.debug(
            f"Updated batch for {old_item.item.name}: "
            f"old_batch={old_batch.batch_number if old_batch else None}, "
            f"new_batch={new_batch.batch_number if new_batch else None}"
        )

    @staticmethod
    def _delete_item(txn_item: TransactionItem):
        """Delete a transaction item and reverse its stock changes"""
        # Reverse the stock change
        TransactionService._reverse_stock_change(txn_item)

        # Delete the item
        txn_item.delete()

    @staticmethod
    def _create_item_from_data(txn: Transaction, item_data: Dict):
        """Create a new transaction item from data"""
        txn_item = TransactionItem.objects.create(
            transaction=txn,
            item=item_data['item'],
            batch=item_data.get('batch'),
            quantity=item_data['quantity'],
            txn_item_price=item_data['txn_item_price'],
            txn_item_discount=item_data.get('txn_item_discount', 0),
        )

        # Apply stock change
        TransactionService._apply_stock_change(
            txn_item,
            quantity_change=item_data['quantity'],
            is_new=True
        )

    @staticmethod
    def _apply_stock_change(
        txn_item: TransactionItem,
        quantity_change: Decimal,
        is_new: bool = False
    ):
        """
        Apply stock changes for a transaction item.

        Args:
            txn_item: The transaction item
            quantity_change: The quantity to add/subtract
            is_new: Whether this is a new item (for logging)
        """
        # Determine stock direction based on transaction type
        if txn_item.transaction.transaction_type == 'PURCHASE':
            stock_change = quantity_change  # Increase stock
        else:  # SALE
            stock_change = -quantity_change  # Decrease stock

        # IMPORTANT: Refresh item from database to avoid using cached/stale data
        # This prevents double-counting when delete+create happens in same transaction
        try:
            item = Item.objects.select_for_update().get(id=txn_item.item.id)
            item.current_stock += stock_change
            item.save(update_fields=['current_stock'])
        except Exception as e:
            logger.error(
                f"Failed to apply stock change for item {txn_item.item.id}: {e}", exc_info=True)
            raise

        # Update batch stock if applicable
        if txn_item.batch:
            item_batch, created = ItemBatch.objects.get_or_create(
                item=item,
                batch=txn_item.batch
            )

            # Update purchase price for purchases
            if txn_item.transaction.transaction_type == 'PURCHASE':
                item_batch.purchase_price = txn_item.txn_item_price

            item_batch.current_stock += stock_change
            item_batch.save(
                update_fields=['current_stock', 'purchase_price']
                if txn_item.transaction.transaction_type == 'PURCHASE'
                else ['current_stock']
            )

        logger.debug(
            f"{'Applied' if is_new else 'Updated'} stock for {item.name}: "
            f"change={stock_change}, new_stock={item.current_stock}"
        )

    @staticmethod
    def _reverse_stock_change(txn_item: TransactionItem):
        """Reverse stock changes when deleting a transaction item"""
        # Calculate reverse stock change
        if txn_item.transaction.transaction_type == 'PURCHASE':
            stock_change = -txn_item.quantity  # Reverse the increase
        else:  # SALE
            stock_change = txn_item.quantity  # Reverse the decrease

        # IMPORTANT: Refresh item from database to avoid using cached/stale data
        item = Item.objects.select_for_update().get(id=txn_item.item.id)
        item.current_stock += stock_change
        item.save(update_fields=['current_stock'])

        # Update batch stock if applicable
        if txn_item.batch:
            item_batch, _ = ItemBatch.objects.get_or_create(
                item=item,
                batch=txn_item.batch
            )
            item_batch.current_stock += stock_change
            item_batch.save(update_fields=['current_stock'])

        logger.debug(
            f"Reversed stock for {item.name}: "
            f"change={stock_change}, new_stock={item.current_stock}"
        )

    @staticmethod
    def delete_transaction_items(txn: Transaction):
        """Delete all items from a transaction and reverse stock changes"""
        with transaction.atomic():
            for txn_item in txn.items.all():
                TransactionService._reverse_stock_change(txn_item)
                txn_item.delete()

            txn.calculate_total()
            logger.info(f"Deleted all items from transaction {txn.transaction_number}")

    @staticmethod
    def soft_delete_transaction(txn: Transaction):
        """
        Soft delete a transaction:
        1. Remove all items (reverses stock)
        2. Reverse party balance
        3. Mark as deleted
        """
        with transaction.atomic():
            # 1. Remove all items (reverses stock)
            # We use update_transaction_items with empty list to clear items properly
            TransactionService.update_transaction_items(txn, [])

            # 2. Reverse party balance (subtract the total amount)
            # We don't need to update party balance as we are assuming the implicit
            # reversal of money by the vendor to the party i.e., vendor has already returned
            # paid amount and received the goods leading to removal of transaction

            # 3. Mark as deleted
            txn.is_deleted = True
            txn.deleted_at = timezone.now()
            txn.save(update_fields=['is_deleted', 'deleted_at'])

            logger.info(f"Soft deleted transaction {txn.transaction_number}")

    @staticmethod
    def _update_party_balance(party, amount: Decimal, transaction_type: str):
        """
        Update party balance based on transaction type.

        Signal Logic was:
        - Purchase: party.balance -= amount (We owe more negative? or We paid?)
          (If diff is positive (total increased), balance decreases. So Purchase = Negative balance impact.)
        - Sale: party.balance += amount (They owe us more)
        """
        if transaction_type == 'PURCHASE':
            party.balance -= amount
        else:  # SALE
            party.balance += amount

        party.save(update_fields=['balance'])
        logger.info(
            f"Updated balance for {party.name} by {amount} ({transaction_type}). New balance: {party.balance}")
