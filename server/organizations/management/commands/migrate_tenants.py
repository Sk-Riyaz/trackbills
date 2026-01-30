from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from organizations.models import Organization, UserProfile
from parties.models import Party
from items.models import Item, Category, Batch, ItemBatch, Unit
from transactions.models import Transaction, TransactionItem
from manufacturing.models import ProductionOrder, StockLedger, Recipe

class Command(BaseCommand):
    help = 'Migrates existing data to a default organization'

    def handle(self, *args, **options):
        # 1. Create Default Organization
        org, created = Organization.objects.get_or_create(
            name="Default Organization",
            defaults={
                'address': 'Default Address',
                'is_active': True
            }
        )
        
        if created:
            self.stdout.write(self.style.SUCCESS(f'Created default organization: {org.name}'))
        else:
            self.stdout.write(f'Using existing default organization: {org.name}')

        # 2. Assign Users to Organization
        users = User.objects.all()
        for user in users:
            if not hasattr(user, 'profile'):
                UserProfile.objects.create(user=user, organization=org)
                self.stdout.write(f'Assigned user {user.username} to {org.name}')

        # 3. Migrate Models
        # List of models that have the 'organization' field
        models_to_migrate = [
            Party,
            Item,
            Category,
            Batch,
            Unit,
            # ItemBatch doesn't have organization directly, it links Item/Batch
        ]
        
        # Batch update is faster
        for model in models_to_migrate:
            count = model.objects.filter(organization__isnull=True).update(organization=org)
            self.stdout.write(f'Updated {count} {model.__name__} records')

        # Transaction
        count = Transaction.objects.filter(organization__isnull=True).update(organization=org)
        self.stdout.write(f'Updated {count} Transaction records')

        # Manufacturing
        mfg_models = [ProductionOrder, StockLedger, Recipe]
        for model in mfg_models:
            count = model.objects.filter(organization__isnull=True).update(organization=org)
            self.stdout.write(f'Updated {count} {model.__name__} records')

        self.stdout.write(self.style.SUCCESS('Data migration completed successfully'))
