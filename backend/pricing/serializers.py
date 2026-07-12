from rest_framework import serializers
from .models import PricingZone, PricingRule, PricingRuleSurcharge

class PricingZoneSerializer(serializers.ModelSerializer):
    class Meta:
        model = PricingZone
        fields = '__all__'

class PricingRuleSurchargeSerializer(serializers.ModelSerializer):
    class Meta:
        model = PricingRuleSurcharge
        fields = '__all__'

class PricingRuleSerializer(serializers.ModelSerializer):
    surcharges = PricingRuleSurchargeSerializer(many=True, read_only=True)
    
    class Meta:
        model = PricingRule
        fields = '__all__'
        read_only_fields = ('tenant',)
