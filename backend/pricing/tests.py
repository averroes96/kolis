from decimal import Decimal
from django.test import TestCase
from tenants.models import Tenant
from reference.models import Wilaya, Commune
from sellers.models import Seller, SellerLink
from .models import Zone, ZoneMember, PricingGrid, PricingRule
from .services import PricingService

class PricingServiceTests(TestCase):
    def setUp(self):
        self.tenant = Tenant.objects.create(slug='test', name='Test Carrier')
        self.wilaya_algiers = Wilaya.objects.create(code=16, name_fr='Alger', name_ar='الجزائر')
        self.wilaya_tamanrasset = Wilaya.objects.create(code=11, name_fr='Tamanrasset', name_ar='تمنراست')
        
        self.commune_centre = Commune.objects.create(wilaya=self.wilaya_algiers, name_fr='Alger Centre', km_from_chef_lieu=0)
        self.commune_far = Commune.objects.create(wilaya=self.wilaya_tamanrasset, name_fr='In Guezzam', km_from_chef_lieu=400)
        
        self.seller = Seller.objects.create(phone_primary='+213555000000', name='Test Seller')
        self.seller_link = SellerLink.objects.create(tenant=self.tenant, seller=self.seller, rto_fee_override=Decimal('150'))

        self.zone_algiers = Zone.objects.create(tenant=self.tenant, name='Zone Algiers')
        ZoneMember.objects.create(zone=self.zone_algiers, wilaya=self.wilaya_algiers)

        self.zone_south = Zone.objects.create(tenant=self.tenant, name='Deep South')
        ZoneMember.objects.create(zone=self.zone_south, wilaya=self.wilaya_tamanrasset)

        self.grid = PricingGrid.objects.create(tenant=self.tenant, name='Standard Grid', valid_from='2024-01-01T00:00:00Z')
        
        PricingRule.objects.create(
            grid=self.grid, zone=self.zone_algiers, delivery_type='home',
            weight_min_kg=0, weight_max_kg=5, base_price=500,
            volumetric_divisor=5000
        )
        PricingRule.objects.create(
            grid=self.grid, zone=self.zone_south, delivery_type='home',
            weight_min_kg=0, weight_max_kg=5, base_price=1200,
            commune_distance_threshold_km=50, commune_distance_surcharge=200,
            deep_south_threshold_km=100, deep_south_surcharge=300,
            volumetric_divisor=5000
        )

    def test_golden_file_standard_algiers(self):
        quote = PricingService.quote_shipment(
            tenant_id=self.tenant.id,
            seller_link=self.seller_link,
            commune=self.commune_centre,
            delivery_type='home',
            real_weight_kg=Decimal('1.0')
        )
        self.assertEqual(quote['base_price'], Decimal('500'))
        self.assertEqual(quote['surcharges'], Decimal('0'))
        self.assertEqual(quote['total_fee'], Decimal('500'))

    def test_golden_file_deep_south_with_distance_surcharge(self):
        quote = PricingService.quote_shipment(
            tenant_id=self.tenant.id,
            seller_link=self.seller_link,
            commune=self.commune_far,
            delivery_type='home',
            real_weight_kg=Decimal('1.0')
        )
        self.assertEqual(quote['base_price'], Decimal('1200'))
        self.assertEqual(quote['surcharges'], Decimal('300'))
        self.assertEqual(quote['total_fee'], Decimal('1500'))

    def test_golden_file_volumetric_weight(self):
        PricingRule.objects.create(
            grid=self.grid, zone=self.zone_algiers, delivery_type='home',
            weight_min_kg=5.01, weight_max_kg=30, base_price=1000,
            volumetric_divisor=5000
        )
        
        quote = PricingService.quote_shipment(
            tenant_id=self.tenant.id,
            seller_link=self.seller_link,
            commune=self.commune_centre,
            delivery_type='home',
            real_weight_kg=Decimal('1.0'),
            length_cm=50, width_cm=50, height_cm=50
        )
        self.assertEqual(quote['billed_weight'], Decimal('25'))
        self.assertEqual(quote['base_price'], Decimal('1000'))
