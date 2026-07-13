from rest_framework import viewsets
from .models import SellerLink
from .serializers import SellerLinkSerializer

class SellerLinkViewSet(viewsets.ModelViewSet):
    serializer_class = SellerLinkSerializer
    
    def get_queryset(self):
        qs = SellerLink.tenant_objects.all()
        if getattr(self.request.user, 'role', None) == 'seller':
            qs = qs.filter(id=self.request.user.seller_link.id)
        return qs

    def perform_create(self, serializer):
        serializer.save(tenant=self.request.tenant)
