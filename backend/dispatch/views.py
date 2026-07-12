from rest_framework import viewsets, status
from rest_framework.views import APIView
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Runsheet, RunsheetStop
from .serializers import RunsheetSerializer
from ledger.services import LedgerService

class RunsheetViewSet(viewsets.ModelViewSet):
    serializer_class = RunsheetSerializer

    def get_queryset(self):
        return Runsheet.tenant_objects.all()

    def perform_create(self, serializer):
        serializer.save(tenant=self.request.tenant)

    @action(detail=True, methods=['post'])
    def closeout(self, request, pk=None):
        runsheet = self.get_object()
        declared_cash = request.data.get('declared_cash')
        
        if runsheet.status == Runsheet.Status.LOCKED:
            return Response({"error": "Runsheet is already locked."}, status=status.HTTP_400_BAD_REQUEST)
            
        pending_stops = runsheet.stops.filter(outcome=RunsheetStop.Outcome.PENDING).exists()
        if pending_stops:
            return Response({"error": "Cannot close runsheet with pending stops. (E10)"}, status=status.HTTP_400_BAD_REQUEST)
            
        expected_cash = sum(
            stop.shipment.cod_amount 
            for stop in runsheet.stops.filter(outcome=RunsheetStop.Outcome.DELIVERED)
        )
        
        runsheet.declared_cash = declared_cash
        runsheet.expected_cash = expected_cash
        runsheet.variance = declared_cash - expected_cash if declared_cash is not None else 0
        runsheet.status = Runsheet.Status.CLOSING
        runsheet.save()
        
        if runsheet.variance != 0:
            LedgerService.post_driver_variance(
                tenant=runsheet.tenant,
                driver=runsheet.driver,
                variance_amount=runsheet.variance,
                source_runsheet=runsheet,
                created_by=request.user
            )
        
        return Response({
            "status": "closing",
            "expected_cash": expected_cash,
            "variance": runsheet.variance
        })

from shipments.models import Shipment
from shipments.services import ShipmentTransitionService

class DriverOutcomeBatchView(APIView):
    def post(self, request):
        outcomes = request.data.get('outcomes', [])
        results = []
        
        for outcome in outcomes:
            idempotency_key = outcome.get('idempotency_key')
            shipment_id = outcome.get('shipment_id')
            trigger = outcome.get('trigger')
            
            try:
                shipment = Shipment.objects.get(id=shipment_id, tenant=request.tenant)
                event = ShipmentTransitionService.transition(
                    shipment=shipment,
                    event_trigger=trigger,
                    actor_user=request.user,
                    idempotency_key=idempotency_key,
                    payload=outcome.get('payload', {})
                )
                results.append({"idempotency_key": idempotency_key, "status": "success", "event_id": event.id})
            except Exception as e:
                results.append({"idempotency_key": idempotency_key, "status": "error", "message": str(e)})
                
        return Response({"results": results})
