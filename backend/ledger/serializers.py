from rest_framework import serializers
from .models import LedgerEntry, PayoutStatement

class LedgerEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = LedgerEntry
        fields = '__all__'
        read_only_fields = ('tenant', 'idempotency_key')

class PayoutStatementSerializer(serializers.ModelSerializer):
    class Meta:
        model = PayoutStatement
        fields = '__all__'
        read_only_fields = ('tenant', 'number')
