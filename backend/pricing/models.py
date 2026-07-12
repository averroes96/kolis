from django.db import models
from core.models import UUIDModel
from tenants.models import Tenant
from reference.models import Wilaya
from core.managers import TenantManager

class Zone(UUIDModel):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    name = models.CharField(max_length=100)

    objects = models.Manager()
    tenant_objects = TenantManager()

    def __str__(self):
        return self.name

class ZoneMember(UUIDModel):
    zone = models.ForeignKey(Zone, on_delete=models.CASCADE, related_name='members')
    wilaya = models.ForeignKey(Wilaya, on_delete=models.CASCADE)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['zone', 'wilaya'], name='unique_zone_wilaya')
        ]

class PricingGrid(UUIDModel):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    name = models.CharField(max_length=100)
    valid_from = models.DateTimeField()
    superseded_by = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True)

    objects = models.Manager()
    tenant_objects = TenantManager()

    def __str__(self):
        return self.name

class PricingRule(UUIDModel):
    class DeliveryType(models.TextChoices):
        HOME = 'home', 'Home'
        STOPDESK = 'stopdesk', 'Stopdesk'
        EXCHANGE = 'exchange', 'Exchange'
        RETURN = 'return', 'Return'

    grid = models.ForeignKey(PricingGrid, on_delete=models.CASCADE, related_name='rules')
    zone = models.ForeignKey(Zone, on_delete=models.CASCADE)
    delivery_type = models.CharField(max_length=20, choices=DeliveryType.choices)
    
    weight_min_kg = models.DecimalField(max_digits=6, decimal_places=2, default=0.0)
    weight_max_kg = models.DecimalField(max_digits=6, decimal_places=2)
    
    base_price = models.DecimalField(max_digits=12, decimal_places=2)
    
    commune_distance_surcharge = models.DecimalField(max_digits=12, decimal_places=2, default=0.0)
    commune_distance_threshold_km = models.IntegerField(default=50)
    deep_south_surcharge = models.DecimalField(max_digits=12, decimal_places=2, default=0.0)
    deep_south_threshold_km = models.IntegerField(default=100)
    
    volumetric_divisor = models.IntegerField(default=5000)

    def __str__(self):
        return f"{self.zone.name} - {self.delivery_type} - {self.weight_min_kg}-{self.weight_max_kg}kg"
