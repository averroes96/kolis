from rest_framework import serializers
from .models import SellerLink

class SellerLinkSerializer(serializers.ModelSerializer):
    class Meta:
        model = SellerLink
        fields = '__all__'
        read_only_fields = ('tenant',)
