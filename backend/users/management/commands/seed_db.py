from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from tenants.models import Tenant, Hub

User = get_user_model()

class Command(BaseCommand):
    help = 'Seeds the database with initial fixtures (Tenant, Admin, Driver)'

    def handle(self, *args, **kwargs):
        self.stdout.write("Seeding database...")
        
        # 1. Create Tenant
        tenant, created = Tenant.objects.get_or_create(
            name="Kolis Demo",
            defaults={
                'slug': 'demo',
            }
        )
        if created:
            self.stdout.write(self.style.SUCCESS('Created Tenant: Kolis Demo'))

        # 2. Create Hub
        hub, created = Hub.objects.get_or_create(
            tenant=tenant,
            name="Algiers HQ",
        )
        if created:
            self.stdout.write(self.style.SUCCESS('Created Hub: Algiers HQ'))

        # 3. Create Admin User
        if not User.objects.filter(phone='0000000000').exists():
            admin = User.objects.create_superuser(
                phone='0000000000',
                password='password123',
                email='admin@kolis.app',
                tenant=tenant
            )
            self.stdout.write(self.style.SUCCESS('Created Admin: phone 0000000000 (username: demo_0000000000) / password123'))

        # 4. Create Driver User
        if not User.objects.filter(phone='0555123456').exists():
            driver = User.objects.create_user(
                phone='0555123456',
                password='password123',
                tenant=tenant,
                role=User.Role.DRIVER
            )
            self.stdout.write(self.style.SUCCESS('Created Driver: phone 0555123456 (username: demo_0555123456) / password123'))

        # 5. Create Reference Data (Wilaya, Commune)
        from reference.models import Wilaya, Commune
        wilaya, _ = Wilaya.objects.get_or_create(code=16, defaults={'name_fr': 'Alger', 'name_ar': 'الجزائر'})
        commune, _ = Commune.objects.get_or_create(wilaya=wilaya, name_fr='Bab Ezzouar', defaults={'name_ar': 'باب الزوار'})
        self.stdout.write(self.style.SUCCESS('Created Wilaya (16) and Commune (Bab Ezzouar)'))

        # 6. Create Seller and SellerLink
        from sellers.models import Seller, SellerLink
        seller, _ = Seller.objects.get_or_create(phone_primary='0777000111', defaults={'name': 'Kolis Store'})
        seller_link, _ = SellerLink.objects.get_or_create(tenant=tenant, seller=seller)
        self.stdout.write(self.style.SUCCESS('Created Seller: Kolis Store'))

        # 7. Create Pricing Engine Models
        from pricing.models import Zone, ZoneMember, PricingGrid, PricingRule
        from django.utils import timezone
        
        # Create a Capital Zone
        capital_zone, _ = Zone.objects.get_or_create(tenant=tenant, name='Capital Zone')
        ZoneMember.objects.get_or_create(zone=capital_zone, wilaya=wilaya) # Link Algiers to Capital Zone
        
        # Create a Default Pricing Grid
        grid, _ = PricingGrid.objects.get_or_create(
            tenant=tenant, 
            name='Standard Grid 2026', 
            defaults={'valid_from': timezone.now()}
        )
        
        # Create rules for Home Delivery
        PricingRule.objects.get_or_create(
            grid=grid, zone=capital_zone, delivery_type='home', weight_min_kg=0.0, weight_max_kg=5.0,
            defaults={'base_price': 400.0, 'volumetric_divisor': 5000}
        )
        PricingRule.objects.get_or_create(
            grid=grid, zone=capital_zone, delivery_type='home', weight_min_kg=5.01, weight_max_kg=15.0,
            defaults={'base_price': 600.0, 'volumetric_divisor': 5000}
        )
        PricingRule.objects.get_or_create(
            grid=grid, zone=capital_zone, delivery_type='stopdesk', weight_min_kg=0.0, weight_max_kg=10.0,
            defaults={'base_price': 250.0, 'volumetric_divisor': 5000}
        )
        self.stdout.write(self.style.SUCCESS('Created Pricing Grid & Rules'))

        self.stdout.write(self.style.SUCCESS('Database seeding completed successfully!'))
