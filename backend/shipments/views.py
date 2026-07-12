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
        return Shipment.tenant_objects.all()

    def perform_create(self, serializer):
        tracking_code = f"DZ-{str(uuid6.uuid7())[:8].upper()}"
        fee_snapshot = {}
        
        serializer.save(
            tenant=self.request.tenant, 
            tracking_code=tracking_code,
            fee_snapshot=fee_snapshot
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
