"""
URL configuration for core project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/4.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import TokenRefreshView
from .auth_views import CustomTokenObtainPairView
from rest_framework.routers import DefaultRouter

from shipments.views import ShipmentViewSet
from dispatch import views as dispatch_views
from dispatch.views import RunsheetViewSet
from tenants.views import TenantViewSet, HubViewSet
from pricing.views import ZoneViewSet, PricingGridViewSet, PricingRuleViewSet
from sellers.views import SellerLinkViewSet
from ledger.views import LedgerEntryViewSet, PayoutStatementViewSet
from reference.views import WilayaViewSet, CommuneViewSet
from users.views import UserViewSet

router = DefaultRouter()
router.register(r'shipments', ShipmentViewSet, basename='shipment')
router.register(r'runsheets', RunsheetViewSet, basename='runsheet')
router.register(r'tenants', TenantViewSet, basename='tenant')
router.register(r'hubs', HubViewSet, basename='hub')
router.register(r'zones', ZoneViewSet, basename='zone')
router.register(r'pricing-grids', PricingGridViewSet, basename='pricinggrid')
router.register(r'pricing-rules', PricingRuleViewSet, basename='pricingrule')
router.register(r'sellers', SellerLinkViewSet, basename='seller')
router.register(r'ledger', LedgerEntryViewSet, basename='ledger')
router.register(r'payout-statements', PayoutStatementViewSet, basename='payout-statement')
router.register(r'wilayas', WilayaViewSet, basename='wilaya')
router.register(r'communes', CommuneViewSet, basename='commune')
router.register(r'users', UserViewSet, basename='user')

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/auth/login/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/v1/auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/v1/driver/outcomes/', dispatch_views.DriverOutcomeBatchView.as_view(), name='driver_outcomes'),
    path('api/v1/', include(router.urls)),
]
