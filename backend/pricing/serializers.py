from rest_framework import serializers
from .models import Zone, PricingGrid, PricingRule

class ZoneSerializer(serializers.ModelSerializer):
    class Meta:
        model = Zone
        fields = '__all__'
        read_only_fields = ('tenant',)

class PricingGridSerializer(serializers.ModelSerializer):
    class Meta:
        model = PricingGrid
        fields = '__all__'
        read_only_fields = ('tenant',)

class PricingRuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = PricingRule
        fields = '__all__'
