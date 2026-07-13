from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)

        # Add custom claims
        token['tenant_id'] = str(user.tenant.id) if user.tenant else None
        token['role'] = user.role
        
        if user.role == 'seller' and user.seller_link:
            token['seller_link_id'] = str(user.seller_link.id)
        
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        
        data['role'] = self.user.role
        if self.user.role == 'seller' and self.user.seller_link:
            data['seller_link_id'] = str(self.user.seller_link.id)
            
        return data

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer
