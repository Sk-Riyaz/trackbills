from django.core.management.base import BaseCommand
from items.models import Unit, Category


class Command(BaseCommand):
    help = 'Seed initial data for Units and Categories'

    def handle(self, *args, **options):
        self.stdout.write('Seeding initial data...')
        
        # Create initial units
        units_data = [
            {'name': 'Unit', 'short_name': 'Unit', 'is_deletable': False, 'is_editable': False},
            {'name': 'Kilograms', 'short_name': 'kg', 'is_deletable': False, 'is_editable': False},
            {'name': 'Grams', 'short_name': 'g', 'is_deletable': False, 'is_editable': False},
            {'name': 'Liters', 'short_name': 'L', 'is_deletable': True, 'is_editable': True},
            {'name': 'Milliliters', 'short_name': 'ml', 'is_deletable': True, 'is_editable': True},
            {'name': 'Pieces', 'short_name': 'pcs', 'is_deletable': True, 'is_editable': True},
            {'name': 'Boxes', 'short_name': 'box', 'is_deletable': True, 'is_editable': True},
            {'name': 'Dozens', 'short_name': 'doz', 'is_deletable': True, 'is_editable': True},
            {'name': 'Meters', 'short_name': 'm', 'is_deletable': True, 'is_editable': True},
        ]
        
        units_created = 0
        for unit_data in units_data:
            unit, created = Unit.objects.get_or_create(
                short_name=unit_data['short_name'],
                defaults=unit_data
            )
            if created:
                units_created += 1
                self.stdout.write(self.style.SUCCESS(f'  ✓ Created unit: {unit.name} ({unit.short_name})'))
            else:
                self.stdout.write(f'  - Unit already exists: {unit.name} ({unit.short_name})')
        
        # Create initial categories
        categories_data = [
            {'name': 'Bulk'},
            {'name': 'Retail'},
            {'name': 'Wholesale'},
            {'name': 'Raw Materials'},
            {'name': 'Finished Goods'},
        ]
        
        categories_created = 0
        for category_data in categories_data:
            category, created = Category.objects.get_or_create(**category_data)
            if created:
                categories_created += 1
                self.stdout.write(self.style.SUCCESS(f'  ✓ Created category: {category.name}'))
            else:
                self.stdout.write(f'  - Category already exists: {category.name}')
        
        self.stdout.write(self.style.SUCCESS(
            f'\nSeeding complete! Created {units_created} units and {categories_created} categories.'
        ))
