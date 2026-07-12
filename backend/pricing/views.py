from rest_framework import viewsets
from .models import PricingZone, PricingRule
from .serializers import PricingZoneSerializer, PricingRuleSerializer

class PricingZoneViewSet(viewsets.ModelViewSet):
    serializer_class = PricingZoneSerializer
    
    def get_queryset(self):
        return PricingZone.tenant_objects.all()

    def perform_create(self, serializer):
        serializer.save(tenant=self.request.tenant)

class PricingRuleViewSet(viewsets.ModelViewSet):
    serializer_class = PricingRuleSerializer
    
    def get_queryset(self):
        return PricingRule.tenant_objects.all()

    def perform_create(self, serializer):
        serializer.save(tenant=self.request.tenant)
