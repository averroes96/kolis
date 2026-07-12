from rest_framework import serializers
from .models import Runsheet, RunsheetStop

class RunsheetStopSerializer(serializers.ModelSerializer):
    class Meta:
        model = RunsheetStop
        fields = '__all__'

class RunsheetSerializer(serializers.ModelSerializer):
    stops = RunsheetStopSerializer(many=True, read_only=True)
    
    class Meta:
        model = Runsheet
        fields = '__all__'
        read_only_fields = ('tenant', 'status', 'declared_cash', 'expected_cash', 'variance', 'locked_at', 'locked_by')
