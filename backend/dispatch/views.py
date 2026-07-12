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

    def create(self, request, *args, **kwargs):
        from django.db import transaction
        from shipments.models import Shipment
        from shipments.services import ShipmentTransitionService
        from datetime import date
        
        # Inject date and hub since frontend only sends driver and shipment_ids
        shipment_ids = request.data.get('shipment_ids', [])
        if not request.data.get('date'):
            request.data['date'] = date.today().isoformat()
        if not request.data.get('hub') and shipment_ids:
            first_shipment = Shipment.objects.filter(id=shipment_ids[0]).first()
            if first_shipment:
                request.data['hub'] = str(first_shipment.hub.id)
        
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        with transaction.atomic():
            runsheet = serializer.save(tenant=request.tenant)
            
            shipments = Shipment.objects.filter(id__in=shipment_ids, tenant=request.tenant)
            
            for i, shipment in enumerate(shipments):
                # 1. Create the Stop
                RunsheetStop.objects.create(
                    runsheet=runsheet,
                    shipment=shipment,
                    position=i + 1
                )
                
                # 2. Transition Shipment to Dispatched
                ShipmentTransitionService.transition(
                    shipment=shipment,
                    event_trigger='dispatch',
                    actor_user=request.user,
                    payload={"runsheet_id": str(runsheet.id)}
                )

        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    @action(detail=False, methods=['get'])
    def today(self, request):
        # Find the active runsheet for the requesting driver
        from django.utils import timezone
        runsheet = self.get_queryset().filter(
            driver=request.user,
            status__in=[Runsheet.Status.OPEN, Runsheet.Status.IN_PROGRESS, Runsheet.Status.CLOSING]
        ).order_by('-created_at').first()

        if not runsheet:
            return Response({"error": "No active runsheet found"}, status=status.HTTP_404_NOT_FOUND)
            
        serializer = self.get_serializer(runsheet)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def closeout(self, request, pk=None):
        from django.utils import timezone
        from decimal import Decimal
        from ledger.services import LedgerService
        from .models import RunsheetStop

        runsheet = self.get_object()
        
        if runsheet.status == Runsheet.Status.LOCKED:
            return Response({"error": "Runsheet is already locked."}, status=status.HTTP_400_BAD_REQUEST)
            
        declared_cash_str = request.data.get('declared_cash')
        if declared_cash_str is None:
            return Response({"error": "declared_cash is required."}, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            declared_cash = Decimal(str(declared_cash_str))
        except:
            return Response({"error": "Invalid declared_cash value."}, status=status.HTTP_400_BAD_REQUEST)
            
        # Auto-fail pending stops
        pending_stops = runsheet.stops.filter(outcome=RunsheetStop.Outcome.PENDING)
        if pending_stops.exists():
            from shipments.services import ShipmentTransitionService
            from reference.models import ReasonCode
            rc, _ = ReasonCode.objects.get_or_create(category='failure', label_fr='End of shift', defaults={'tenant': request.tenant, 'label_ar': 'نهاية الدوام'})
            for stop in pending_stops:
                ShipmentTransitionService.transition(
                    shipment=stop.shipment, 
                    event_trigger='fail_attempt', 
                    actor_user=request.user, 
                    reason_code=rc
                )
                stop.outcome = RunsheetStop.Outcome.FAILED
                stop.save()
            
        # Calculate expected cash
        delivered_stops = runsheet.stops.filter(outcome=RunsheetStop.Outcome.DELIVERED)
        expected_cash = sum(stop.shipment.cod_amount for stop in delivered_stops)
        
        variance = declared_cash - expected_cash
        
        # Log Ledger Entries
        if declared_cash > 0:
            LedgerService.post_cash_handoff(
                tenant=request.tenant,
                driver=runsheet.driver,
                declared_cash=declared_cash,
                source_runsheet=runsheet,
                created_by=request.user
            )
            
        if variance != 0:
            LedgerService.post_driver_variance(
                tenant=request.tenant,
                driver=runsheet.driver,
                variance_amount=variance,
                source_runsheet=runsheet,
                created_by=request.user
            )
            
        # Lock runsheet
        runsheet.expected_cash = expected_cash
        runsheet.declared_cash = declared_cash
        runsheet.variance = variance
        runsheet.status = Runsheet.Status.LOCKED
        runsheet.locked_at = timezone.now()
        runsheet.locked_by = request.user
        runsheet.save()
        
        return Response({"status": "success", "variance": variance, "expected": expected_cash, "declared": declared_cash})


from shipments.models import Shipment
from shipments.services import ShipmentTransitionService

class DriverOutcomeBatchView(APIView):
    def post(self, request):
        # Support both batch and single item
        if 'outcomes' in request.data:
            outcomes = request.data.get('outcomes', [])
        else:
            outcomes = [request.data]
            
        results = []
        
        for outcome in outcomes:
            idempotency_key = outcome.get('idempotency_key') or request.headers.get('Idempotency-Key')
            shipment_id = outcome.get('shipment_id')
            trigger = outcome.get('trigger')
            
            try:
                from django.db import transaction
                with transaction.atomic():
                    shipment = Shipment.objects.select_for_update().get(id=shipment_id, tenant=request.tenant)
                    
                    # Ensure mock reason_code for fail_attempt MVP
                    payload = outcome.get('payload', {})
                    if trigger == 'fail_attempt':
                        from reference.models import ReasonCode
                        rc, _ = ReasonCode.objects.get_or_create(category='failure', label_fr='Client absent', defaults={'tenant': request.tenant, 'label_ar': 'الزبون غائب'})
                        kwargs = {'reason_code': rc}
                    else:
                        kwargs = {}
                        
                    event = ShipmentTransitionService.transition(
                        shipment=shipment,
                        event_trigger=trigger,
                        actor_user=request.user,
                        idempotency_key=idempotency_key,
                        payload=payload,
                        **kwargs
                    )
                    
                    # Update the stop outcome
                    stop = RunsheetStop.objects.filter(shipment=shipment, runsheet__status__in=[Runsheet.Status.OPEN, Runsheet.Status.IN_PROGRESS, Runsheet.Status.CLOSING]).first()
                    if stop:
                        if trigger == 'deliver':
                            stop.outcome = RunsheetStop.Outcome.DELIVERED
                        elif trigger == 'fail_attempt':
                            stop.outcome = RunsheetStop.Outcome.FAILED
                        stop.save()

                    results.append({"idempotency_key": idempotency_key, "status": "success", "event_id": event.id})
            except Exception as e:
                results.append({"idempotency_key": idempotency_key, "status": "error", "message": str(e)})
                
        # If single item was submitted, return single result object for ease of use
        if 'outcomes' not in request.data and len(results) == 1:
            if results[0]['status'] == 'error':
                return Response(results[0], status=status.HTTP_400_BAD_REQUEST)
            return Response(results[0])
            
        return Response({"results": results})
