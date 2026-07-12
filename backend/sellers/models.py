from django.db import models
from core.models import UUIDModel
from tenants.models import Tenant
from core.managers import TenantManager

class Seller(UUIDModel):
    phone_primary = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=255)
    nif = models.CharField(max_length=50, null=True, blank=True)
    rc = models.CharField(max_length=50, null=True, blank=True)
    ai = models.CharField(max_length=50, null=True, blank=True)

    def __str__(self):
        return self.name

class SellerLink(UUIDModel):
    class CreditTerms(models.TextChoices):
        DEDUCT = 'deduct', 'Deduct from COD'
        INVOICE = 'invoice', 'Invoiced Monthly'

    class PayoutMethod(models.TextChoices):
        CASH = 'cash', 'Cash at Hub'
        CCP = 'ccp', 'CCP'
        BANK = 'bank', 'Bank Transfer'

    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    seller = models.ForeignKey(Seller, on_delete=models.CASCADE, related_name='links')
    
    pickup_addresses = models.JSONField(default=list)
    
    pricing_override_grid = models.ForeignKey('pricing.PricingGrid', on_delete=models.SET_NULL, null=True, blank=True)
    rto_fee_override = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    recovery_override = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    
    credit_terms = models.CharField(max_length=20, choices=CreditTerms.choices, default=CreditTerms.DEDUCT)
    payout_method = models.CharField(max_length=20, choices=PayoutMethod.choices, default=PayoutMethod.CASH)
    payout_details = models.JSONField(default=dict)

    objects = models.Manager()
    tenant_objects = TenantManager()

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['tenant', 'seller'], name='unique_tenant_seller')
        ]

    def __str__(self):
        return f"{self.seller.name} - {self.tenant.slug}"
