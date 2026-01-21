"""
Unit tests for Transaction Service Layer
Tests stock management, transaction creation, updates, and deletions
"""
from decimal import Decimal
from django.test import TestCase
from django.utils import timezone

from parties.models import Party
from items.models import Item, Unit, Batch, ItemBatch
from .models import Transaction, TransactionItem
from .services import TransactionService


class TransactionServiceTestCase(TestCase):
    """Test cases for TransactionService"""

    def setUp(self):
        """Set up test data"""
        # Create units
        self.unit_kg = Unit.objects.create(name="Kilogram", short_name="kg")
        self.unit_pcs = Unit.objects.create(name="Pieces", short_name="pcs")

        # Create parties
        self.supplier = Party.objects.create(
            name="Test Supplier",
            balance=0
        )
        self.customer = Party.objects.create(
            name="Test Customer",
            balance=0
        )

        # Create items
        self.item1 = Item.objects.create(
            name="Widget A",
            unit=self.unit_pcs,
            current_stock=0,
            opening_stock=0,
            purchase_price=10.00,
            sale_price=15.00
        )
        self.item2 = Item.objects.create(
            name="Widget B",
            unit=self.unit_kg,
            current_stock=50,
            opening_stock=50,
            purchase_price=20.00,
            sale_price=30.00
        )

        # Create batches
        self.batch1 = Batch.objects.create(batch_number="BATCH-001")
        self.batch2 = Batch.objects.create(batch_number="BATCH-002")

    def test_create_purchase_transaction_updates_stock(self):
        """Test that creating a purchase transaction increases stock"""
        initial_stock = self.item1.current_stock

        items_data = [{
            'item': self.item1,
            'quantity': Decimal('100'),
            'txn_item_price': Decimal('10.00'),
            'txn_item_discount': Decimal('0'),
        }]

        txn = TransactionService.create_transaction(
            party=self.supplier,
            transaction_type='PURCHASE',
            items_data=items_data,
            paid_amount=Decimal('1000.00')
        )

        # Refresh item from DB
        self.item1.refresh_from_db()

        # Assertions
        self.assertIsNotNone(txn)
        self.assertEqual(txn.transaction_type, 'PURCHASE')
        self.assertEqual(txn.items.count(), 1)
        self.assertEqual(self.item1.current_stock, initial_stock + 100)
        self.assertEqual(txn.total_amount, Decimal('1000.00'))

    def test_create_sale_transaction_decreases_stock(self):
        """Test that creating a sale transaction decreases stock"""
        initial_stock = self.item2.current_stock  # 50

        items_data = [{
            'item': self.item2,
            'quantity': Decimal('20'),
            'txn_item_price': Decimal('30.00'),
            'txn_item_discount': Decimal('0'),
        }]

        txn = TransactionService.create_transaction(
            party=self.customer,
            transaction_type='SALE',
            items_data=items_data,
            paid_amount=Decimal('600.00')
        )

        # Refresh item from DB
        self.item2.refresh_from_db()

        # Assertions
        self.assertEqual(self.item2.current_stock, initial_stock - 20)  # 50 - 20 = 30
        self.assertEqual(txn.total_amount, Decimal('600.00'))

    def test_create_purchase_with_batch_tracking(self):
        """Test purchase with batch tracking updates both item and batch stock"""
        initial_item_stock = self.item1.current_stock

        items_data = [{
            'item': self.item1,
            'quantity': Decimal('50'),
            'txn_item_price': Decimal('12.00'),
            'txn_item_discount': Decimal('0'),
            'batch_number': 'BATCH-001'
        }]

        txn = TransactionService.create_transaction(
            party=self.supplier,
            transaction_type='PURCHASE',
            items_data=items_data,
            paid_amount=Decimal('600.00')
        )

        # Refresh item
        self.item1.refresh_from_db()

        # Check item stock
        self.assertEqual(self.item1.current_stock, initial_item_stock + 50)

        # Check batch stock
        item_batch = ItemBatch.objects.get(item=self.item1, batch=self.batch1)
        self.assertEqual(item_batch.current_stock, Decimal('50'))
        self.assertEqual(item_batch.purchase_price, Decimal('12.00'))

    def test_create_transaction_with_batch_splits(self):
        """Test creating transaction with multiple batch splits for same item"""
        items_data = [{
            'item': self.item1,
            'txn_item_price': Decimal('10.00'),
            'txn_item_discount': Decimal('0'),
            'batch_details': [
                {'batch': self.batch1.id, 'quantity': Decimal('30')},
                {'batch': self.batch2.id, 'quantity': Decimal('70')},
            ]
        }]

        txn = TransactionService.create_transaction(
            party=self.supplier,
            transaction_type='PURCHASE',
            items_data=items_data,
            paid_amount=Decimal('1000.00')
        )

        # Refresh item
        self.item1.refresh_from_db()

        # Should create 2 transaction items
        self.assertEqual(txn.items.count(), 2)

        # Total stock should be 100
        self.assertEqual(self.item1.current_stock, Decimal('100'))

        # Check individual batch stocks
        batch1_stock = ItemBatch.objects.get(item=self.item1, batch=self.batch1).current_stock
        batch2_stock = ItemBatch.objects.get(item=self.item1, batch=self.batch2).current_stock
        self.assertEqual(batch1_stock, Decimal('30'))
        self.assertEqual(batch2_stock, Decimal('70'))

    def test_update_transaction_items_differential_increase(self):
        """Test updating transaction item quantity applies differential stock change (increase)"""
        # Create initial transaction
        items_data = [{
            'item': self.item1,
            'quantity': Decimal('50'),
            'txn_item_price': Decimal('10.00'),
            'txn_item_discount': Decimal('0'),
        }]

        txn = TransactionService.create_transaction(
            party=self.supplier,
            transaction_type='PURCHASE',
            items_data=items_data,
            paid_amount=Decimal('500.00')
        )

        self.item1.refresh_from_db()
        initial_stock_after_create = self.item1.current_stock  # Should be 50

        # Update quantity from 50 to 80 (+30)
        updated_items_data = [{
            'item': self.item1,
            'quantity': Decimal('80'),
            'txn_item_price': Decimal('10.00'),
            'txn_item_discount': Decimal('0'),
        }]

        TransactionService.update_transaction_items(txn, updated_items_data)

        # Refresh item
        self.item1.refresh_from_db()

        # Stock should increase by differential (30)
        self.assertEqual(self.item1.current_stock, initial_stock_after_create + 30)  # 50 + 30 = 80

    def test_update_transaction_items_differential_decrease(self):
        """Test updating transaction item quantity applies differential stock change (decrease)"""
        # Create initial transaction with 100 items
        items_data = [{
            'item': self.item1,
            'quantity': Decimal('100'),
            'txn_item_price': Decimal('10.00'),
            'txn_item_discount': Decimal('0'),
        }]

        txn = TransactionService.create_transaction(
            party=self.supplier,
            transaction_type='PURCHASE',
            items_data=items_data,
            paid_amount=Decimal('1000.00')
        )

        self.item1.refresh_from_db()
        initial_stock = self.item1.current_stock  # Should be 100

        # Update quantity from 100 to 60 (-40)
        updated_items_data = [{
            'item': self.item1,
            'quantity': Decimal('60'),
            'txn_item_price': Decimal('10.00'),
            'txn_item_discount': Decimal('0'),
        }]

        TransactionService.update_transaction_items(txn, updated_items_data)

        # Refresh item
        self.item1.refresh_from_db()

        # Stock should decrease by differential (40)
        self.assertEqual(self.item1.current_stock, initial_stock - 40)  # 100 - 40 = 60

    def test_update_transaction_items_add_new_item(self):
        """Test adding a new item to existing transaction"""
        # Create transaction with item1 only
        items_data = [{
            'item': self.item1,
            'quantity': Decimal('50'),
            'txn_item_price': Decimal('10.00'),
            'txn_item_discount': Decimal('0'),
        }]

        txn = TransactionService.create_transaction(
            party=self.supplier,
            transaction_type='PURCHASE',
            items_data=items_data,
            paid_amount=Decimal('500.00')
        )

        initial_item2_stock = self.item2.current_stock

        # Add item2 to the transaction
        updated_items_data = [
            {
                'item': self.item1,
                'quantity': Decimal('50'),
                'txn_item_price': Decimal('10.00'),
                'txn_item_discount': Decimal('0'),
            },
            {
                'item': self.item2,
                'quantity': Decimal('25'),
                'txn_item_price': Decimal('20.00'),
                'txn_item_discount': Decimal('0'),
            }
        ]

        TransactionService.update_transaction_items(txn, updated_items_data)

        # Refresh items
        self.item1.refresh_from_db()
        self.item2.refresh_from_db()

        # item1 stock unchanged (still 50)
        self.assertEqual(self.item1.current_stock, Decimal('50'))

        # item2 stock increased by 25
        self.assertEqual(self.item2.current_stock, initial_item2_stock + 25)

        # Transaction should have 2 items now
        self.assertEqual(txn.items.count(), 2)

    def test_update_transaction_items_remove_item(self):
        """Test removing an item from existing transaction reverses its stock"""
        # Create transaction with 2 items
        items_data = [
            {
                'item': self.item1,
                'quantity': Decimal('50'),
                'txn_item_price': Decimal('10.00'),
                'txn_item_discount': Decimal('0'),
            },
            {
                'item': self.item2,
                'quantity': Decimal('30'),
                'txn_item_price': Decimal('20.00'),
                'txn_item_discount': Decimal('0'),
            }
        ]

        txn = TransactionService.create_transaction(
            party=self.supplier,
            transaction_type='PURCHASE',
            items_data=items_data,
            paid_amount=Decimal('1100.00')
        )

        self.item1.refresh_from_db()
        self.item2.refresh_from_db()
        item1_stock_before_remove = self.item1.current_stock
        item2_stock_before_remove = self.item2.current_stock

        # Remove item1, keep only item2
        updated_items_data = [{
            'item': self.item2,
            'quantity': Decimal('30'),
            'txn_item_price': Decimal('20.00'),
            'txn_item_discount': Decimal('0'),
        }]

        TransactionService.update_transaction_items(txn, updated_items_data)

        # Refresh items
        self.item1.refresh_from_db()
        self.item2.refresh_from_db()

        # item1 stock should be reversed (decreased by 50)
        self.assertEqual(self.item1.current_stock, item1_stock_before_remove - 50)

        # item2 stock unchanged
        self.assertEqual(self.item2.current_stock, item2_stock_before_remove)

        # Transaction should have 1 item now
        self.assertEqual(txn.items.count(), 1)

    def test_delete_transaction_items_reverses_stock(self):
        """Test deleting all items reverses stock changes"""
        # Create transaction
        items_data = [{
            'item': self.item1,
            'quantity': Decimal('75'),
            'txn_item_price': Decimal('10.00'),
            'txn_item_discount': Decimal('0'),
        }]

        txn = TransactionService.create_transaction(
            party=self.supplier,
            transaction_type='PURCHASE',
            items_data=items_data,
            paid_amount=Decimal('750.00')
        )

        self.item1.refresh_from_db()
        stock_after_create = self.item1.current_stock  # Should be 75

        # Delete all items
        TransactionService.delete_transaction_items(txn)

        # Refresh item
        self.item1.refresh_from_db()

        # Stock should be reversed back to 0
        self.assertEqual(self.item1.current_stock, stock_after_create - 75)
        self.assertEqual(txn.items.count(), 0)

    def test_sale_transaction_stock_decrease(self):
        """Test sale transaction decreases stock correctly"""
        # First purchase to add stock
        purchase_items = [{
            'item': self.item1,
            'quantity': Decimal('100'),
            'txn_item_price': Decimal('10.00'),
            'txn_item_discount': Decimal('0'),
        }]

        TransactionService.create_transaction(
            party=self.supplier,
            transaction_type='PURCHASE',
            items_data=purchase_items,
            paid_amount=Decimal('1000.00')
        )

        self.item1.refresh_from_db()
        stock_after_purchase = self.item1.current_stock  # Should be 100

        # Now make a sale
        sale_items = [{
            'item': self.item1,
            'quantity': Decimal('35'),
            'txn_item_price': Decimal('15.00'),
            'txn_item_discount': Decimal('0'),
        }]

        sale_txn = TransactionService.create_transaction(
            party=self.customer,
            transaction_type='SALE',
            items_data=sale_items,
            paid_amount=Decimal('525.00')
        )

        # Refresh item
        self.item1.refresh_from_db()

        # Stock should decrease by 35
        self.assertEqual(self.item1.current_stock, stock_after_purchase - 35)  # 100 - 35 = 65

    def test_transaction_total_calculation(self):
        """Test transaction total is calculated correctly"""
        items_data = [
            {
                'item': self.item1,
                'quantity': Decimal('10'),
                'txn_item_price': Decimal('10.00'),
                'txn_item_discount': Decimal('5.00'),  # (10 * 10) - 5 = 95
            },
            {
                'item': self.item2,
                'quantity': Decimal('5'),
                'txn_item_price': Decimal('20.00'),
                'txn_item_discount': Decimal('0'),  # (5 * 20) = 100
            }
        ]

        txn = TransactionService.create_transaction(
            party=self.supplier,
            transaction_type='PURCHASE',
            items_data=items_data,
            shipping_charges=Decimal('10.00'),
            txn_discount=Decimal('5.00'),
            paid_amount=Decimal('200.00')
        )

        # Total = 95 + 100 + 10 (shipping) - 5 (discount) = 200
        self.assertEqual(txn.total_amount, Decimal('200.00'))

    def test_batch_stock_tracking_on_update(self):
        """Test batch stock is correctly updated when transaction is modified"""
        # Create purchase with batch
        items_data = [{
            'item': self.item1,
            'quantity': Decimal('50'),
            'txn_item_price': Decimal('10.00'),
            'txn_item_discount': Decimal('0'),
            'batch_number': 'BATCH-001'
        }]

        txn = TransactionService.create_transaction(
            party=self.supplier,
            transaction_type='PURCHASE',
            items_data=items_data,
            paid_amount=Decimal('500.00')
        )

        # Check initial batch stock
        item_batch = ItemBatch.objects.get(item=self.item1, batch=self.batch1)
        self.assertEqual(item_batch.current_stock, Decimal('50'))

        # Update quantity from 50 to 80
        updated_items_data = [{
            'item': self.item1,
            'quantity': Decimal('80'),
            'txn_item_price': Decimal('10.00'),
            'txn_item_discount': Decimal('0'),
            'batch_number': 'BATCH-001'
        }]

        TransactionService.update_transaction_items(txn, updated_items_data)

        # Refresh batch stock
        item_batch.refresh_from_db()

        # Batch stock should be updated to 80
        self.assertEqual(item_batch.current_stock, Decimal('80'))

    def test_multiple_transactions_cumulative_stock(self):
        """Test multiple transactions accumulate stock correctly"""
        initial_stock = self.item1.current_stock  # 0

        # Transaction 1: Purchase 50
        items_data_1 = [{
            'item': self.item1,
            'quantity': Decimal('50'),
            'txn_item_price': Decimal('10.00'),
            'txn_item_discount': Decimal('0'),
        }]
        TransactionService.create_transaction(
            party=self.supplier,
            transaction_type='PURCHASE',
            items_data=items_data_1,
            paid_amount=Decimal('500.00')
        )

        self.item1.refresh_from_db()
        self.assertEqual(self.item1.current_stock, initial_stock + 50)

        # Transaction 2: Purchase 30 more
        items_data_2 = [{
            'item': self.item1,
            'quantity': Decimal('30'),
            'txn_item_price': Decimal('10.00'),
            'txn_item_discount': Decimal('0'),
        }]
        TransactionService.create_transaction(
            party=self.supplier,
            transaction_type='PURCHASE',
            items_data=items_data_2,
            paid_amount=Decimal('300.00')
        )

        self.item1.refresh_from_db()
        self.assertEqual(self.item1.current_stock, initial_stock + 80)  # 50 + 30

        # Transaction 3: Sale 20
        items_data_3 = [{
            'item': self.item1,
            'quantity': Decimal('20'),
            'txn_item_price': Decimal('15.00'),
            'txn_item_discount': Decimal('0'),
        }]
        TransactionService.create_transaction(
            party=self.customer,
            transaction_type='SALE',
            items_data=items_data_3,
            paid_amount=Decimal('300.00')
        )

        self.item1.refresh_from_db()
        self.assertEqual(self.item1.current_stock, initial_stock + 60)  # 80 - 20

    def test_line_item_amount_calculation(self):
        """Test that line item amount is calculated correctly"""
        items_data = [{
            'item': self.item1,
            'quantity': Decimal('10'),
            'txn_item_price': Decimal('25.00'),
            'txn_item_discount': Decimal('50.00'),
        }]

        txn = TransactionService.create_transaction(
            party=self.supplier,
            transaction_type='PURCHASE',
            items_data=items_data,
            paid_amount=Decimal('200.00')
        )

        # Get the transaction item
        txn_item = txn.items.first()

        # Amount = (quantity * price) - discount = (10 * 25) - 50 = 200
        self.assertEqual(txn_item.amount, Decimal('200.00'))
