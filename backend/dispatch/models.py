from django.db import models
from django.conf import settings
from core.models import UUIDModel
from tenants.models import Tenant, Hub
from shipments.models import Shipment, ShipmentEvent
from core.managers import TenantManager

class Runsheet(UUIDModel):
    class Status(models.TextChoices):
        OPEN = 'open', 'Open'
        IN_PROGRESS = 'in_progress', 'In Progress'
        CLOSING = 'closing', 'Closing'
        LOCKED = 'locked', 'Locked'

    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    hub = models.ForeignKey(Hub, on_delete=models.RESTRICT)
    driver = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.RESTRICT, related_name='runsheets')
    date = models.DateField()
    
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.OPEN)
    
    declared_cash = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    expected_cash = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    variance = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    
    locked_at = models.DateTimeField(null=True, blank=True)
    locked_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.RESTRICT, null=True, blank=True, related_name='locked_runsheets')

    objects = models.Manager()
    tenant_objects = TenantManager()

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['driver', 'date'], 
                condition=models.Q(status__in=['open', 'in_progress']),
                name='unique_open_runsheet_per_driver_date'
            )
        ]

    def __str__(self):
        return f"{self.driver} - {self.date}"

class RunsheetStop(UUIDModel):
    class Outcome(models.TextChoices):
        DELIVERED = 'delivered', 'Delivered'
        FAILED = 'failed', 'Failed'
        PENDING = 'pending', 'Pending'

    runsheet = models.ForeignKey(Runsheet, on_delete=models.CASCADE, related_name='stops')
    shipment = models.ForeignKey(Shipment, on_delete=models.RESTRICT)
    position = models.IntegerField()
    
    outcome = models.CharField(max_length=20, choices=Outcome.choices, default=Outcome.PENDING)
    outcome_event = models.ForeignKey(ShipmentEvent, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['runsheet', 'shipment'], name='unique_runsheet_shipment')
        ]
        ordering = ['position']

    def __str__(self):
        return f"{self.runsheet} - Stop {self.position}"
