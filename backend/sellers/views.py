from rest_framework import viewsets
from .models import SellerLink
from .serializers import SellerLinkSerializer

class SellerLinkViewSet(viewsets.ModelViewSet):
    serializer_class = SellerLinkSerializer
    
    def get_queryset(self):
        return SellerLink.tenant_objects.all()

    def perform_create(self, serializer):
        serializer.save(tenant=self.request.tenant)
