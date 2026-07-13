import uuid6
from django.db import transaction
from .models import Shipment, ShipmentEvent
from reference.models import ReasonCode

class ShipmentTransitionService:
    @staticmethod
    @transaction.atomic
    def transition(
        shipment: Shipment,
        event_trigger: str,
        actor_user=None,
        on_behalf_of_user=None,
        reason_code: ReasonCode = None,
        gps: dict = None,
        idempotency_key: str = None,
        payload: dict = None
    ) -> ShipmentEvent:
        if not idempotency_key:
            idempotency_key = uuid6.uuid7()

        existing_event = ShipmentEvent.objects.filter(idempotency_key=idempotency_key).first()
        if existing_event:
            return existing_event

        current_status = shipment.status
        next_status = None
        
        transitions = {
            (Shipment.Status.DRAFT, 'submit'): Shipment.Status.CREATED,
            (Shipment.Status.CREATED, 'confirm'): Shipment.Status.CONFIRMED,
            (Shipment.Status.CREATED, 'pickup_scan'): Shipment.Status.PICKED_UP,
            (Shipment.Status.CONFIRMED, 'pickup_scan'): Shipment.Status.PICKED_UP,
            (Shipment.Status.PICKED_UP, 'hub_intake'): Shipment.Status.AT_HUB,
            (Shipment.Status.AT_HUB, 'assign_to_runsheet'): Shipment.Status.DISPATCHED,
            (Shipment.Status.AT_HUB, 'dispatch'): Shipment.Status.DISPATCHED,
            (Shipment.Status.DISPATCHED, 'start_runsheet'): Shipment.Status.OUT_FOR_DELIVERY,
            (Shipment.Status.DISPATCHED, 'deliver'): Shipment.Status.DELIVERED,
            (Shipment.Status.OUT_FOR_DELIVERY, 'deliver'): Shipment.Status.DELIVERED,
            (Shipment.Status.DISPATCHED, 'fail_attempt'): Shipment.Status.FAILED_ATTEMPT,
            (Shipment.Status.OUT_FOR_DELIVERY, 'fail_attempt'): Shipment.Status.FAILED_ATTEMPT,
            (Shipment.Status.FAILED_ATTEMPT, 'return_to_hub'): Shipment.Status.AT_HUB,
            (Shipment.Status.FAILED_ATTEMPT, 'auto_return'): Shipment.Status.RETURN_INITIATED,
            (Shipment.Status.AT_HUB, 'auto_return'): Shipment.Status.RETURN_INITIATED,
            (Shipment.Status.RETURN_INITIATED, 'hub_scan'): Shipment.Status.RETURNED_AT_HUB,
            (Shipment.Status.RETURNED_AT_HUB, 'seller_signature'): Shipment.Status.RETURNED_TO_SELLER,
        }
        
        next_status = transitions.get((current_status, event_trigger))
        
        # Add flexibility for MVP
        if event_trigger == 'dispatch' and current_status in [Shipment.Status.CREATED, Shipment.Status.DRAFT]:
            next_status = Shipment.Status.DISPATCHED
        
        if not next_status:
            if event_trigger == 'cancel' and current_status in [Shipment.Status.CREATED, Shipment.Status.CONFIRMED]:
                next_status = Shipment.Status.CANCELLED
            elif event_trigger == 'declare_lost':
                next_status = Shipment.Status.LOST
            elif event_trigger == 'declare_damaged':
                next_status = Shipment.Status.DAMAGED
            else:
                raise ValueError(f"Invalid transition from {current_status} via {event_trigger}")

        if event_trigger == 'fail_attempt' and not reason_code:
            raise ValueError("Reason code is required for FAILED_ATTEMPT")
            
        if event_trigger == 'fail_attempt':
            shipment.attempts += 1
            
        shipment.status = next_status
        shipment.save()
        
        if next_status == Shipment.Status.DELIVERED:
            from ledger.services import LedgerService
            LedgerService.post_cod_collection(tenant=shipment.tenant, shipment=shipment, actor_user=actor_user)
        elif next_status == Shipment.Status.RETURNED_TO_SELLER:
            from ledger.services import LedgerService
            LedgerService.post_rto_fee(tenant=shipment.tenant, shipment=shipment, actor_user=actor_user)        
        last_event = shipment.events.order_by('-seq').first()
        next_seq = (last_event.seq + 1) if last_event else 1
        
        event = ShipmentEvent.objects.create(
            shipment=shipment,
            seq=next_seq,
            from_status=current_status,
            to_status=next_status,
            reason_code=reason_code,
            actor_user=actor_user,
            on_behalf_of_user=on_behalf_of_user,
            gps=gps,
            device_ts=payload.get('device_ts') if payload else None,
            idempotency_key=idempotency_key,
            payload=payload or {}
        )
        
        return event
