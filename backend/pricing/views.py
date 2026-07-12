from rest_framework import viewsets
from .models import Zone, PricingGrid, PricingRule
from .serializers import ZoneSerializer, PricingGridSerializer, PricingRuleSerializer

class ZoneViewSet(viewsets.ModelViewSet):
    serializer_class = ZoneSerializer
    
    def get_queryset(self):
        return Zone.tenant_objects.all()

    def perform_create(self, serializer):
        serializer.save(tenant=self.request.tenant)

class PricingGridViewSet(viewsets.ModelViewSet):
    serializer_class = PricingGridSerializer
    
    def get_queryset(self):
        return PricingGrid.tenant_objects.all()

    def perform_create(self, serializer):
        serializer.save(tenant=self.request.tenant)

class PricingRuleViewSet(viewsets.ModelViewSet):
    serializer_class = PricingRuleSerializer
    
    def get_queryset(self):
        return PricingRule.objects.filter(grid__tenant=self.request.tenant)
