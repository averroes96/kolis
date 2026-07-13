from rest_framework import serializers
from .models import Shipment

class ShipmentSerializer(serializers.ModelSerializer):
    wilaya_name = serializers.CharField(source='wilaya.name_fr', read_only=True)
    commune_name = serializers.CharField(source='commune.name_fr', read_only=True)

    class Meta:
        model = Shipment
        fields = '__all__'
        read_only_fields = ('tenant', 'tracking_code', 'status', 'attempts', 'fee_snapshot', 'billed_weight')
        extra_kwargs = {
            'seller_link': {'required': False},
            'hub': {'required': False}
        }
