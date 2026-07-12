from celery import shared_task
from django.db.models import Sum
from .models import LedgerEntry

@shared_task
def invariant_check_task(tenant_id):
    """
    Nightly job recomputes balances from scratch and alerts on drift (FR-8.2).
    """
    entries = LedgerEntry.objects.filter(tenant_id=tenant_id)
    total_debits = entries.aggregate(Sum('debit'))['debit__sum'] or 0
    total_credits = entries.aggregate(Sum('credit'))['credit__sum'] or 0
    
    if total_debits != total_credits:
        # Trigger alert (e.g. Sentry)
        print(f"INVARIANT FAILURE: Tenant {tenant_id} ledger drift detected. Debits: {total_debits}, Credits: {total_credits}")
        return False
    return True

@shared_task
def generate_payout_statement(tenant_id, seller_link_id, period_start, period_end):
    """
    Payout run per settlement cycle (FR-8.3).
    Generates statement, PDF, and posts seller_payout ledger entry.
    MVP placeholder.
    """
    return True
