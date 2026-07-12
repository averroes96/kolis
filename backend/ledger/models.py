from django.db import models
from django.conf import settings
from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType
from core.models import UUIDModel
from tenants.models import Tenant
from sellers.models import SellerLink
from core.managers import TenantManager

class PayoutStatement(UUIDModel):
    class Status(models.TextChoices):
        ISSUED = 'issued', 'Issued'
        PAID = 'paid', 'Paid'
        VOID = 'void', 'Void'

    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    seller_link = models.ForeignKey(SellerLink, on_delete=models.RESTRICT)
    
    number = models.IntegerField()
    period_start = models.DateField()
    period_end = models.DateField()
    
    total_cod = models.DecimalField(max_digits=12, decimal_places=2)
    total_fees = models.DecimalField(max_digits=12, decimal_places=2)
    net_payout = models.DecimalField(max_digits=12, decimal_places=2)
    
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ISSUED)
    pdf_url = models.URLField(max_length=1024, null=True, blank=True)
    snapshot = models.JSONField(default=dict)

    objects = models.Manager()
    tenant_objects = TenantManager()

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['tenant', 'number'], name='unique_statement_number_per_tenant')
        ]

class LedgerEntry(UUIDModel):
    class AccountType(models.TextChoices):
        SELLER = 'seller', 'Seller'
        DRIVER = 'driver', 'Driver'
        CAISSE = 'caisse', 'Caisse (Hub)'
        REVENUE = 'revenue', 'Revenue'
        LIABILITY = 'liability', 'Liability'
        ADJUSTMENT = 'adjustment', 'Adjustment'

    class EntryType(models.TextChoices):
        COD_COLLECTED = 'cod_collected', 'COD Collected'
        DELIVERY_FEE = 'delivery_fee', 'Delivery Fee'
        RTO_FEE = 'rto_fee', 'RTO Fee'
        RECOVERY_FEE = 'recovery_fee', 'Recovery Fee'
        INSURANCE_FEE = 'insurance_fee', 'Insurance Fee'
        STORAGE_FEE = 'storage_fee', 'Storage Fee'
        DRIVER_VARIANCE = 'driver_variance', 'Driver Variance'
        SELLER_PAYOUT = 'seller_payout', 'Seller Payout'
        LIABILITY_COMPENSATION = 'liability_compensation', 'Liability Comp'
        MANUAL_ADJUSTMENT = 'manual_adjustment', 'Manual Adjustment'
        CASH_HANDOFF = 'cash_handoff', 'Cash Handoff'

    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    txn_id = models.UUIDField()
    
    account_type = models.CharField(max_length=20, choices=AccountType.choices)
    account_ref = models.CharField(max_length=255) # E.g., user.id, seller.id
    
    entry_type = models.CharField(max_length=50, choices=EntryType.choices)
    
    debit = models.DecimalField(max_digits=12, decimal_places=2, default=0.0)
    credit = models.DecimalField(max_digits=12, decimal_places=2, default=0.0)
    
    # Polymorphic source
    source_type = models.ForeignKey(ContentType, on_delete=models.RESTRICT, null=True, blank=True)
    source_id = models.UUIDField(null=True, blank=True)
    source_object = GenericForeignKey('source_type', 'source_id')
    
    statement = models.ForeignKey(PayoutStatement, on_delete=models.RESTRICT, null=True, blank=True)
    
    idempotency_key = models.UUIDField(unique=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.RESTRICT, null=True, blank=True)
    note = models.TextField(null=True, blank=True)

    objects = models.Manager()
    tenant_objects = TenantManager()

    # PRD constraint: SUM(debits)=SUM(credits) per txn enforced at app level or DB trigger.
    # Entry cannot have UPDATE/DELETE grants.
