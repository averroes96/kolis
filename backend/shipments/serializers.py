from rest_framework import serializers
from .models import Shipment

class ShipmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Shipment
        fields = '__all__'
        read_only_fields = ('tenant', 'tracking_code', 'status', 'attempts', 'fee_snapshot', 'billed_weight')
        extra_kwargs = {
            'seller_link': {'required': False},
            'hub': {'required': False}
        }
