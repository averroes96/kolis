from rest_framework import viewsets
from .models import LedgerEntry, PayoutStatement
from .serializers import LedgerEntrySerializer, PayoutStatementSerializer

class LedgerEntryViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Ledger entries are strictly append-only. Only reading is allowed via API.
    Creation happens internally via LedgerService.
    """
    serializer_class = LedgerEntrySerializer
    
    def get_queryset(self):
        return LedgerEntry.tenant_objects.all()

class PayoutStatementViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Statements are generated via tasks.
    """
    serializer_class = PayoutStatementSerializer
    
    def get_queryset(self):
        return PayoutStatement.tenant_objects.all()
