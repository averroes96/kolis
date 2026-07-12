from django.db import transaction
import uuid6
from .models import LedgerEntry

class LedgerService:
    @staticmethod
    @transaction.atomic
    def post_driver_variance(tenant, driver, variance_amount, source_runsheet, idempotency_key=None, created_by=None):
        if not idempotency_key:
            idempotency_key = uuid6.uuid7()
            
        txn_id = uuid6.uuid7()
        
        if variance_amount > 0:
            LedgerEntry.objects.create(
                tenant=tenant, txn_id=txn_id,
                account_type=LedgerEntry.AccountType.DRIVER, account_ref=str(driver.id),
                entry_type=LedgerEntry.EntryType.DRIVER_VARIANCE,
                credit=variance_amount, debit=0,
                source_object=source_runsheet, idempotency_key=idempotency_key, created_by=created_by
            )
            LedgerEntry.objects.create(
                tenant=tenant, txn_id=txn_id,
                account_type=LedgerEntry.AccountType.CAISSE, account_ref=str(source_runsheet.hub.id),
                entry_type=LedgerEntry.EntryType.DRIVER_VARIANCE,
                credit=0, debit=variance_amount,
                source_object=source_runsheet, idempotency_key=uuid6.uuid7(), created_by=created_by
            )
        elif variance_amount < 0:
            shortage = abs(variance_amount)
            LedgerEntry.objects.create(
                tenant=tenant, txn_id=txn_id,
                account_type=LedgerEntry.AccountType.DRIVER, account_ref=str(driver.id),
                entry_type=LedgerEntry.EntryType.DRIVER_VARIANCE,
                credit=0, debit=shortage,
                source_object=source_runsheet, idempotency_key=idempotency_key, created_by=created_by
            )
            LedgerEntry.objects.create(
                tenant=tenant, txn_id=txn_id,
                account_type=LedgerEntry.AccountType.CAISSE, account_ref=str(source_runsheet.hub.id),
                credit=shortage, debit=0,
                source_object=source_runsheet, idempotency_key=uuid6.uuid7(), created_by=created_by
            )

    @staticmethod
    @transaction.atomic
    def post_cash_handoff(tenant, driver, declared_cash, source_runsheet, idempotency_key=None, created_by=None):
        if declared_cash <= 0:
            return
            
        if not idempotency_key:
            idempotency_key = uuid6.uuid7()
            
        txn_id = uuid6.uuid7()
        
        # Credit Driver (they gave us cash, so their debt decreases)
        LedgerEntry.objects.create(
            tenant=tenant, txn_id=txn_id,
            account_type=LedgerEntry.AccountType.DRIVER, account_ref=str(driver.id),
            entry_type=LedgerEntry.EntryType.CASH_HANDOFF,
            credit=declared_cash, debit=0,
            source_object=source_runsheet, idempotency_key=idempotency_key, created_by=created_by
        )
        
        # Debit Caisse (the hub receives the cash, asset increases)
        LedgerEntry.objects.create(
            tenant=tenant, txn_id=txn_id,
            account_type=LedgerEntry.AccountType.CAISSE, account_ref=str(source_runsheet.hub.id),
            entry_type=LedgerEntry.EntryType.CASH_HANDOFF,
            credit=0, debit=declared_cash,
            source_object=source_runsheet, idempotency_key=uuid6.uuid7(), created_by=created_by
        )

    @staticmethod
    @transaction.atomic
    def post_cod_collection(tenant, shipment, actor_user=None):
        txn_id = uuid6.uuid7()
        
        # Credit Seller Account (we owe them this cash)
        LedgerEntry.objects.create(
            tenant=tenant, txn_id=txn_id,
            account_type=LedgerEntry.AccountType.SELLER, account_ref=str(shipment.seller_link.seller.id),
            entry_type=LedgerEntry.EntryType.COD_COLLECTED,
            credit=shipment.cod_amount,
            source_object=shipment,
            idempotency_key=uuid6.uuid7(),
            created_by=actor_user
        )
        
        # Debit Driver Account (driver owes us this cash)
        # Note: If delivered at hub without driver, we'd debit Caisse instead.
        # But MVP assumes delivered via driver.
        driver_id = actor_user.id if actor_user and actor_user.role == 'driver' else 'UNKNOWN'
        
        LedgerEntry.objects.create(
            tenant=tenant, txn_id=txn_id,
            account_type=LedgerEntry.AccountType.DRIVER, account_ref=str(driver_id),
            entry_type=LedgerEntry.EntryType.COD_COLLECTED,
            credit=0, debit=shipment.cod_amount,
            source_object=shipment, idempotency_key=uuid6.uuid7(), created_by=actor_user
        )
