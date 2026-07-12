from rest_framework import viewsets
from .models import Tenant, Hub
from .serializers import TenantSerializer, HubSerializer

class TenantViewSet(viewsets.ModelViewSet):
    queryset = Tenant.objects.all()
    serializer_class = TenantSerializer

class HubViewSet(viewsets.ModelViewSet):
    serializer_class = HubSerializer
    
    def get_queryset(self):
        return Hub.tenant_objects.all()

    def perform_create(self, serializer):
        serializer.save(tenant=self.request.tenant)
