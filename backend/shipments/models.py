from django.db import models
from django.conf import settings
from core.models import UUIDModel
from tenants.models import Tenant, Hub
from sellers.models import SellerLink
from reference.models import Wilaya, Commune, ReasonCode
from core.managers import TenantManager
from pricing.models import PricingRule

class Shipment(UUIDModel):
    class Status(models.TextChoices):
        DRAFT = 'draft', 'Draft'
        CREATED = 'created', 'Created'
        CONFIRMED = 'confirmed', 'Confirmed'
        PICKED_UP = 'picked_up', 'Picked Up'
        AT_HUB = 'at_hub', 'At Hub'
        DISPATCHED = 'dispatched', 'Dispatched'
        OUT_FOR_DELIVERY = 'out_for_delivery', 'Out For Delivery'
        DELIVERED = 'delivered', 'Delivered'
        FAILED_ATTEMPT = 'failed_attempt', 'Failed Attempt'
        RETURN_INITIATED = 'return_initiated', 'Return Initiated'
        RETURNED_AT_HUB = 'returned_at_hub', 'Returned at Hub'
        RETURNED_TO_SELLER = 'returned_to_seller', 'Returned to Seller'
        CANCELLED = 'cancelled', 'Cancelled'
        LOST = 'lost', 'Lost'
        DAMAGED = 'damaged', 'Damaged'

    tracking_code = models.CharField(max_length=50, unique=True, db_index=True)
    
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    hub = models.ForeignKey(Hub, on_delete=models.RESTRICT)
    seller_link = models.ForeignKey(SellerLink, on_delete=models.RESTRICT)
    
    recipient_name = models.CharField(max_length=255)
    phone = models.CharField(max_length=20)
    phone2 = models.CharField(max_length=20, null=True, blank=True)
    phone_hash = models.CharField(max_length=128, null=True, blank=True)
    
    wilaya = models.ForeignKey(Wilaya, on_delete=models.RESTRICT)
    commune = models.ForeignKey(Commune, on_delete=models.RESTRICT)
    address_text = models.TextField()
    gps_hint = models.JSONField(null=True, blank=True)
    
    cod_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.0)
    declared_value = models.DecimalField(max_digits=12, decimal_places=2, default=0.0)
    insured = models.BooleanField(default=False)
    
    delivery_type = models.CharField(max_length=20, choices=PricingRule.DeliveryType.choices)
    weight_kg = models.DecimalField(max_digits=6, decimal_places=2)
    dims_cm = models.JSONField(null=True, blank=True)
    billed_weight = models.DecimalField(max_digits=6, decimal_places=2)
    
    status = models.CharField(max_length=50, choices=Status.choices, default=Status.DRAFT)
    attempts = models.IntegerField(default=0)
    max_attempts_snapshot = models.IntegerField(default=3)
    
    fee_snapshot = models.JSONField(default=dict)
    
    seller_reference = models.CharField(max_length=100, null=True, blank=True)
    
    fragile = models.BooleanField(default=False)
    can_open = models.BooleanField(default=False)
    cancellation_requested = models.BooleanField(default=False)

    objects = models.Manager()
    tenant_objects = TenantManager()

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['seller_link', 'seller_reference'], name='unique_seller_reference')
        ]

    def __str__(self):
        return self.tracking_code

class ShipmentEvent(UUIDModel):
    shipment = models.ForeignKey(Shipment, on_delete=models.CASCADE, related_name='events')
    seq = models.IntegerField()
    
    from_status = models.CharField(max_length=50, choices=Shipment.Status.choices, null=True, blank=True)
    to_status = models.CharField(max_length=50, choices=Shipment.Status.choices)
    reason_code = models.ForeignKey(ReasonCode, on_delete=models.RESTRICT, null=True, blank=True)
    
    actor_user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.RESTRICT, null=True, blank=True, related_name='actor_events')
    on_behalf_of_user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.RESTRICT, null=True, blank=True, related_name='on_behalf_events')
    
    gps = models.JSONField(null=True, blank=True)
    device_ts = models.DateTimeField(null=True, blank=True)
    server_ts = models.DateTimeField(auto_now_add=True)
    idempotency_key = models.UUIDField(unique=True)
    
    payload = models.JSONField(default=dict)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['shipment', 'seq'], name='unique_shipment_seq')
        ]
