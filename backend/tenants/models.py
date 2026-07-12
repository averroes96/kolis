from django.db import models
from core.models import UUIDModel

class Plan(UUIDModel):
    code = models.CharField(max_length=50, unique=True)
    dzd_month = models.DecimalField(max_digits=12, decimal_places=2)
    shipment_cap = models.IntegerField()
    seats = models.IntegerField(null=True, blank=True)
    hubs = models.IntegerField(null=True, blank=True)
    module_flags = models.JSONField(default=dict)
    support_tier = models.CharField(max_length=50)

    def __str__(self):
        return self.code

class Tenant(UUIDModel):
    class DunningState(models.TextChoices):
        CURRENT = 'current', 'Current'
        WARNING = 'warning', 'Warning'
        READ_ONLY = 'read_only', 'Read Only'
        LOCKED = 'locked', 'Locked'

    slug = models.CharField(max_length=63, unique=True, db_index=True)
    name = models.CharField(max_length=255)
    logo_url = models.URLField(max_length=1024, null=True, blank=True)
    brand_color = models.CharField(max_length=7, null=True, blank=True)
    
    settings = models.JSONField(default=dict)
    
    plan = models.ForeignKey(Plan, on_delete=models.RESTRICT, null=True, blank=True)
    dunning_state = models.CharField(
        max_length=20, 
        choices=DunningState.choices, 
        default=DunningState.CURRENT
    )
    
    deleted_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return self.name

class Hub(UUIDModel):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name='hubs')
    name = models.CharField(max_length=100)
    
    # Optional location details
    wilaya = models.ForeignKey('reference.Wilaya', on_delete=models.SET_NULL, null=True, blank=True)
    
    objects = models.Manager()
    from core.managers import TenantManager
    tenant_objects = TenantManager()

    def __str__(self):
        return f"{self.name} ({self.tenant.slug})"
