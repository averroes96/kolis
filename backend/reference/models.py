from django.db import models
from core.models import UUIDModel
from tenants.models import Tenant
from core.managers import TenantManager

class Wilaya(UUIDModel):
    code = models.IntegerField(unique=True)
    name_fr = models.CharField(max_length=100)
    name_ar = models.CharField(max_length=100)

    def __str__(self):
        return f"{self.code} - {self.name_fr}"

class Commune(UUIDModel):
    wilaya = models.ForeignKey(Wilaya, on_delete=models.CASCADE, related_name='communes')
    name_fr = models.CharField(max_length=100)
    name_ar = models.CharField(max_length=100)
    km_from_chef_lieu = models.IntegerField(default=0)

    def __str__(self):
        return f"{self.name_fr} ({self.wilaya.code})"

class ReasonCode(UUIDModel):
    class Category(models.TextChoices):
        FAILURE = 'failure', 'Failure'
        CANCELLATION = 'cancellation', 'Cancellation'

    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, null=True, blank=True, help_text="Null means platform seed")
    category = models.CharField(max_length=20, choices=Category.choices)
    label_fr = models.CharField(max_length=255)
    label_ar = models.CharField(max_length=255)
    is_active = models.BooleanField(default=True)

    objects = models.Manager()
    tenant_objects = TenantManager()

    def __str__(self):
        return self.label_fr
