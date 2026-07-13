import uuid6
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Shipment
from .serializers import ShipmentSerializer
from .services import ShipmentTransitionService

class ShipmentViewSet(viewsets.ModelViewSet):
    serializer_class = ShipmentSerializer

    def get_queryset(self):
        qs = Shipment.tenant_objects.all()
        if getattr(self.request.user, 'role', None) == 'seller':
            qs = qs.filter(seller_link=self.request.user.seller_link)
        return qs

    def perform_create(self, serializer):
        from pricing.services import PricingService
        from rest_framework.exceptions import ValidationError
        from decimal import Decimal
        
        tracking_code = f"DZ-{str(uuid6.uuid7())[:8].upper()}"
        
        vd = serializer.validated_data
        
        seller_link = vd.get('seller_link')
        if getattr(self.request.user, 'role', None) == 'seller':
            seller_link = self.request.user.seller_link
            
        dims = vd.get('dims_cm') or {}
        
        try:
            quote = PricingService.quote_shipment(
                tenant_id=self.request.tenant.id,
                seller_link=seller_link,
                commune=vd['commune'],
                delivery_type=vd['delivery_type'],
                real_weight_kg=vd['weight_kg'],
                length_cm=dims.get('length'),
                width_cm=dims.get('width'),
                height_cm=dims.get('height'),
                is_fragile=vd.get('fragile', False),
                declared_value=vd.get('declared_value')
            )
        except ValueError as e:
            raise ValidationError({"error": str(e)})
            
        fee_snapshot = {k: float(v) if isinstance(v, Decimal) else v for k, v in quote.items()}
        billed_weight = quote.get('billed_weight', vd['weight_kg'])
        
        hub = vd.get('hub')
        if not hub:
            from tenants.models import Hub
            hub = Hub.objects.filter(tenant=self.request.tenant).first()
            if not hub:
                raise ValidationError({"error": "No hub found for this tenant"})
        
        serializer.save(
            tenant=self.request.tenant, 
            tracking_code=tracking_code,
            fee_snapshot=fee_snapshot,
            billed_weight=billed_weight,
            seller_link=seller_link,
            hub=hub
        )
    @action(detail=True, methods=['post'])
    def transition(self, request, pk=None):
        shipment = self.get_object()
        trigger = request.data.get('event_trigger')
        try:
            event = ShipmentTransitionService.transition(
                shipment=shipment,
                event_trigger=trigger,
                actor_user=request.user,
                payload=request.data.get('payload', {})
            )
            return Response({"status": "success", "event_id": event.id})
        except ValueError as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
