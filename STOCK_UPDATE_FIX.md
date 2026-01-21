# Stock Update Refactoring - Service Layer Pattern

## Problem
The stock update logic was duplicated and spread across multiple layers:
1. **Django Signals** (`signals.py`) - Handling stock updates on delete
2. **Model Methods** (`models.py`) - Handling stock updates in save() and delete()
3. **Serializer** (`serializers.py`) - Attempting to coordinate differential updates

This caused:
- ❌ **Double stock updates** when deleting/updating items
- ❌ **Confusion** about where stock logic lives
- ❌ **Hard to test** business logic mixed with data layer
- ❌ **Difficult to maintain** with logic scattered everywhere

## Solution: Service Layer Pattern

We've refactored to use a **clean service layer architecture** that separates concerns:

```
┌─────────────────────────────────────────────┐
│  API Layer (Serializers)                    │
│  - Validates input                          │
│  - Delegates to service layer               │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│  Business Logic Layer (Services)            │
│  - Handles ALL stock management             │
│  - Coordinates complex operations           │
│  - Transaction orchestration                │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│  Data Layer (Models)                        │
│  - Simple data structure                    │
│  - Calculates line item amounts             │
│  - No business logic                        │
└─────────────────────────────────────────────┘
```

## Architecture

### 1. **Service Layer** (`transactions/services.py`)
**Single source of truth for ALL stock management**

```python
TransactionService
├── create_transaction()        # Create + apply stock changes
├── update_transaction_items()  # Update with differential changes
├── delete_transaction_items()  # Delete + reverse stock changes
└── Private helpers:
    ├── _apply_stock_change()   # Add/subtract stock
    ├── _reverse_stock_change() # Undo stock changes
    └── _build_items_map()      # Parse item data
```

**Benefits:**
- ✅ All stock logic in ONE place
- ✅ Easy to test in isolation
- ✅ Explicit control - no surprises
- ✅ Complex orchestration simplified
- ✅ Consistent behavior everywhere

### 2. **Serializer** (`transactions/serializers.py`)
**Thin layer that delegates to service**

```python
TransactionCreateSerializer
├── create()  → TransactionService.create_transaction()
└── update()  → TransactionService.update_transaction_items()
```

**Benefits:**
- ✅ Clean separation of validation and business logic
- ✅ No duplicate logic
- ✅ Easy to understand flow

### 3. **Model** (`transactions/models.py`)
**Clean data layer - NO business logic**

```python
TransactionItem
└── save()  # Only calculates line item amount
# No delete() override - just standard Django delete
```

**Benefits:**
- ✅ Models stay simple and focused
- ✅ No hidden side effects
- ✅ Safe for Django admin, migrations, etc.

### 4. **Signals** (`transactions/signals.py`)
**Only handles party balance updates**

```python
# Removed:
- ❌ store_item_before_delete
- ❌ update_stock_and_balance_on_delete

# Kept:
- ✅ Party balance updates (financial tracking)
```

## Stock Update Flow

### Create Transaction
```
POST /api/transactions/
  ↓
TransactionCreateSerializer.create()
  ↓
TransactionService.create_transaction()
  ├── Creates Transaction header
  ├── For each item:
  │   ├── Creates TransactionItem
  │   └── Calls _apply_stock_change()
  │       ├── Updates Item.current_stock
  │       └── Updates ItemBatch.current_stock (if batched)
  └── Calculates total
```

### Update Transaction
```
PUT /api/transactions/{id}/
  ↓
TransactionCreateSerializer.update()
  ↓
TransactionService.update_transaction_items()
  ├── Builds map of new vs existing items
  ├── For updated items:
  │   ├── Saves new quantity/price
  │   └── Applies DIFFERENTIAL stock change (qty_new - qty_old)
  ├── For deleted items:
  │   ├── Calls _reverse_stock_change()
  │   └── Deletes TransactionItem
  └── For new items:
      ├── Creates TransactionItem
      └── Applies stock change
```

### Delete Transaction Items
```
TransactionService.delete_transaction_items()
  ↓
For each item:
  ├── _reverse_stock_change()
  │   ├── Reverses Item.current_stock
  │   └── Reverses ItemBatch.current_stock
  └── Delete TransactionItem
```

## Key Improvements

### Before (Problematic)
```python
# Stock update logic scattered everywhere! 😵

# In models.py:
def save(self):
    # ... complex stock update logic ...
    
def delete(self):
    # ... complex stock reversal logic ...

# In signals.py:
@receiver(post_delete)
def update_stock(...):
    # ... duplicate stock reversal logic ...

# In serializers.py:
def _update_transaction_items(...):
    # ... manual stock calculations ...
    # ... trying to avoid double updates with flags ...
```

### After (Clean) ✨
```python
# All stock logic in ONE place! 😊

# services.py:
class TransactionService:
    @staticmethod
    def _apply_stock_change(txn_item, quantity_change):
        # Single source of truth for stock updates
        
    @staticmethod
    def _reverse_stock_change(txn_item):
        # Single source of truth for stock reversal

# models.py:
def save(self):
    self.amount = self.quantity * self.price - self.discount
    super().save()  # That's it!

# serializers.py:
def create(self, validated_data):
    return TransactionService.create_transaction(...)  # Delegate!
```

## Usage Examples

### Creating a Transaction
```python
from transactions.services import TransactionService

txn = TransactionService.create_transaction(
    party=supplier,
    transaction_type='PURCHASE',
    items_data=[
        {
            'item': item_obj,
            'quantity': 100,
            'txn_item_price': 50.00,
            'batch_number': 'BATCH-001'
        }
    ],
    paid_amount=5000.00
)
# Stock automatically updated! ✓
```

### Updating Transaction Items
```python
TransactionService.update_transaction_items(
    txn=transaction,
    items_data=new_items_data
)
# Differential stock changes applied! ✓
```

## Testing Benefits

### Easy to Test Business Logic
```python
def test_stock_update():
    # Arrange
    item = Item.objects.create(current_stock=100)
    
    # Act
    TransactionService.create_transaction(
        party=party,
        transaction_type='SALE',
        items_data=[{'item': item, 'quantity': 10, ...}]
    )
    
    # Assert
    item.refresh_from_db()
    assert item.current_stock == 90  # Clear and testable!
```

### Easy to Mock
```python
@patch('transactions.services.TransactionService.create_transaction')
def test_api_endpoint(mock_create):
    # Test API without triggering stock updates
    response = client.post('/api/transactions/', data)
    assert response.status_code == 201
```

## Migration Path

No database migrations needed! This is purely a code refactoring:

1. ✅ Service layer handles all stock logic
2. ✅ Models are simplified
3. ✅ Serializers delegate to service
4. ✅ Signals only handle balance
5. ✅ Existing data works unchanged

## Comparison with Other Patterns

### Why Not Model-Based Logic?
```python
# Django Fat Models approach
❌ Tight coupling of business logic to data layer
❌ Hard to skip logic (e.g., in migrations)
❌ Complex models become unmaintainable
❌ Testing requires database
```

### Why Not Signal-Based Logic?
```python
# Django Signals approach
❌ "Spooky action at a distance"
❌ Hard to debug and trace
❌ Easy to create circular dependencies
❌ Double-update issues
```

### Why Service Layer? ✅
```python
# Service Layer approach
✅ Explicit, clear control flow
✅ Easy to test independently
✅ Separation of concerns
✅ Matches your existing architecture (manufacturing/services.py)
✅ Industry best practice for complex business logic
```

## Summary

| Aspect | Before | After |
|--------|--------|-------|
| **Stock Logic** | Scattered (3 places) | Centralized (1 place) |
| **Model** | Fat, complex | Thin, clean |
| **Serializer** | Mixed concerns | Delegates to service |
| **Signals** | Stock + balance | Balance only |
| **Testability** | Hard | Easy |
| **Maintainability** | Confusing | Clear |
| **Double Updates** | Yes ❌ | No ✅ |

## Next Steps

1. ✅ Service layer created
2. ✅ Models cleaned up
3. ✅ Serializers refactored
4. ✅ Signals simplified
5. 🔄 **Test the changes** (recommended)
6. 🔄 Consider adding unit tests for `TransactionService`

---

**Result:** Clean, maintainable, testable code with a clear separation of concerns! 🎉
