from rest_framework import viewsets
from .models import Wilaya, Commune
from .serializers import WilayaSerializer, CommuneSerializer

class WilayaViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Wilaya.objects.all().order_by('code')
    serializer_class = WilayaSerializer
    pagination_class = None

class CommuneViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = CommuneSerializer
    pagination_class = None

    def get_queryset(self):
        queryset = Commune.objects.all().order_by('name_fr')
        wilaya = self.request.query_params.get('wilaya')
        if wilaya:
            queryset = queryset.filter(wilaya_id=wilaya)
        return queryset
