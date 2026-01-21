# Seed Initial Data

This management command seeds the database with initial Units and Categories.

## Usage

Run manually:
```bash
python manage.py seed_initial_data
```

Or use the justfile command:
```bash
just seed
```

## What Gets Seeded

### Units
- Unit (Unit) - *non-deletable, non-editable*
- Kilograms (kg) - *non-deletable, non-editable*
- Grams (g) - *non-deletable, non-editable*
- Liters (L)
- Milliliters (ml)
- Pieces (pcs)
- Boxes (box)
- Dozens (doz)
- Meters (m)

### Categories
- Bulk
- Retail
- Wholesale
- Raw Materials
- Finished Goods

## Automatic Seeding

The seed command is automatically run after:
- `just migrate` - After applying migrations
- `just reset-db` - After resetting the database
- `just reset-migrations` - After resetting migrations

## Safe to Run Multiple Times

This command uses `get_or_create()` so it's safe to run multiple times. It will only create items that don't already exist.
