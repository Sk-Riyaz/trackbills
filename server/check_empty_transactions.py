from transactions.models import Transaction

print("Checking transactions for items...")
print("=" * 60)

empty_transactions = []
for t in Transaction.objects.all():
    item_count = t.items.count()
    status = "OK" if item_count > 0 else "EMPTY"
    print(f"{t.transaction_number}: {item_count} items, Total: ₹{t.total_amount} [{status}]")
    if item_count == 0:
        empty_transactions.append(t)

print("=" * 60)
print(f"\nSummary:")
print(f"Total transactions: {Transaction.objects.count()}")
print(f"Empty transactions (no items): {len(empty_transactions)}")

if empty_transactions:
    print("\nEmpty transactions:")
    for t in empty_transactions:
        print(f"  - {t.transaction_number} (Party: {t.party.name}, Date: {t.transaction_date})")
