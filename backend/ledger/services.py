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
        
        # Deduct Delivery Fee immediately
        fee = shipment.fee_snapshot.get('total_fee', 0)
        if fee > 0:
            LedgerEntry.objects.create(
                tenant=tenant, txn_id=txn_id,
                account_type=LedgerEntry.AccountType.SELLER, account_ref=str(shipment.seller_link.seller.id),
                entry_type=LedgerEntry.EntryType.DELIVERY_FEE,
                debit=fee,
                source_object=shipment,
                idempotency_key=uuid6.uuid7(),
                created_by=actor_user
            )
            LedgerEntry.objects.create(
                tenant=tenant, txn_id=txn_id,
                account_type=LedgerEntry.AccountType.REVENUE, account_ref="SYSTEM",
                entry_type=LedgerEntry.EntryType.DELIVERY_FEE,
                credit=fee,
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

    @staticmethod
    @transaction.atomic
    def post_rto_fee(tenant, shipment, actor_user=None):
        rto_fee = shipment.fee_snapshot.get('rto_fee', 0)
        if rto_fee <= 0:
            return
            
        txn_id = uuid6.uuid7()
        LedgerEntry.objects.create(
            tenant=tenant, txn_id=txn_id,
            account_type=LedgerEntry.AccountType.SELLER, account_ref=str(shipment.seller_link.seller.id),
            entry_type=LedgerEntry.EntryType.RTO_FEE,
            debit=rto_fee,
            source_object=shipment,
            idempotency_key=uuid6.uuid7(),
            created_by=actor_user
        )
        LedgerEntry.objects.create(
            tenant=tenant, txn_id=txn_id,
            account_type=LedgerEntry.AccountType.REVENUE, account_ref="SYSTEM",
            entry_type=LedgerEntry.EntryType.RTO_FEE,
            credit=rto_fee,
            source_object=shipment,
            idempotency_key=uuid6.uuid7(),
            created_by=actor_user
        )

class PayoutService:
    @staticmethod
    @transaction.atomic
    def generate_statement(tenant, seller_link, actor_user=None):
        from .models import PayoutStatement
        from django.utils import timezone
        
        # Lock unstatemented entries
        entries = LedgerEntry.objects.select_for_update().filter(
            tenant=tenant,
            account_type=LedgerEntry.AccountType.SELLER,
            account_ref=str(seller_link.seller.id),
            statement__isnull=True,
            entry_type__in=[
                LedgerEntry.EntryType.COD_COLLECTED,
                LedgerEntry.EntryType.DELIVERY_FEE,
                LedgerEntry.EntryType.RTO_FEE,
                LedgerEntry.EntryType.MANUAL_ADJUSTMENT,
                LedgerEntry.EntryType.SELLER_PAYOUT
            ]
        )
        
        if not entries.exists():
            raise ValueError("No pending transactions to payout.")
            
        total_cod = sum(e.credit for e in entries if e.entry_type == LedgerEntry.EntryType.COD_COLLECTED)
        total_fees = sum(e.debit for e in entries if e.entry_type in [LedgerEntry.EntryType.DELIVERY_FEE, LedgerEntry.EntryType.RTO_FEE])
        net_payout = total_cod - total_fees
        
        # Generate statement number
        last_statement = PayoutStatement.objects.filter(tenant=tenant).order_by('-number').first()
        next_number = (last_statement.number + 1) if last_statement else 1
        
        statement = PayoutStatement.objects.create(
            tenant=tenant,
            seller_link=seller_link,
            number=next_number,
            period_start=entries.order_by('created_at').first().created_at.date() if hasattr(entries.first(), 'created_at') else timezone.now().date(),
            period_end=timezone.now().date(),
            total_cod=total_cod,
            total_fees=total_fees,
            net_payout=net_payout,
            status=PayoutStatement.Status.ISSUED
        )
        
        entries.update(statement=statement)
        
        if net_payout != 0:
            txn_id = uuid6.uuid7()
            LedgerEntry.objects.create(
                tenant=tenant, txn_id=txn_id,
                account_type=LedgerEntry.AccountType.SELLER, account_ref=str(seller_link.seller.id),
                entry_type=LedgerEntry.EntryType.SELLER_PAYOUT,
                debit=net_payout if net_payout > 0 else 0,
                credit=abs(net_payout) if net_payout < 0 else 0,
                statement=statement,
                idempotency_key=uuid6.uuid7(),
                created_by=actor_user
            )
            
            # Opposing entry goes to Liability (or Bank/Caisse)
            LedgerEntry.objects.create(
                tenant=tenant, txn_id=txn_id,
                account_type=LedgerEntry.AccountType.LIABILITY, account_ref="PAYOUTS",
                entry_type=LedgerEntry.EntryType.SELLER_PAYOUT,
                credit=net_payout if net_payout > 0 else 0,
                debit=abs(net_payout) if net_payout < 0 else 0,
                statement=statement,
                idempotency_key=uuid6.uuid7(),
                created_by=actor_user
            )
            
        return statement
