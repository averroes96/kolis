from rest_framework import viewsets
from rest_framework.decorators import action
from .models import LedgerEntry, PayoutStatement
from .serializers import LedgerEntrySerializer, PayoutStatementSerializer

class LedgerEntryViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Ledger entries are strictly append-only. Only reading is allowed via API.
    Creation happens internally via LedgerService.
    """
    serializer_class = LedgerEntrySerializer
    
    def get_queryset(self):
        qs = LedgerEntry.tenant_objects.all()
        if getattr(self.request.user, 'role', None) == 'seller':
            qs = qs.filter(account_type=LedgerEntry.AccountType.SELLER, account_ref=str(self.request.user.seller_link.seller.id))
        
        statement_id = self.request.query_params.get('statement')
        if statement_id:
            qs = qs.filter(statement_id=statement_id)
            
        return qs

class PayoutStatementViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Statements are generated via tasks.
    """
    serializer_class = PayoutStatementSerializer
    
    def get_queryset(self):
        qs = PayoutStatement.tenant_objects.all()
        if getattr(self.request.user, 'role', None) == 'seller':
            qs = qs.filter(seller_link=self.request.user.seller_link)
        return qs

    @action(detail=False, methods=['post'])
    def generate(self, request):
        from .services import PayoutService
        from sellers.models import SellerLink
        
        seller_link_id = request.data.get('seller_link_id')
        if not seller_link_id:
            from rest_framework.response import Response
            from rest_framework import status
            return Response({"error": "seller_link_id is required"}, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            seller_link = SellerLink.tenant_objects.get(id=seller_link_id, tenant=request.tenant)
            statement = PayoutService.generate_statement(request.tenant, seller_link, request.user)
            serializer = self.get_serializer(statement)
            from rest_framework.response import Response
            return Response(serializer.data)
        except ValueError as e:
            from rest_framework.response import Response
            from rest_framework import status
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except SellerLink.DoesNotExist:
            from rest_framework.response import Response
            from rest_framework import status
            return Response({"error": "SellerLink not found"}, status=status.HTTP_404_NOT_FOUND)
