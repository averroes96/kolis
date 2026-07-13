from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin, BaseUserManager
from django.db import models
from core.models import UUIDModel
from core.managers import TenantManager
from tenants.models import Tenant

class UserManager(BaseUserManager):
    def get_queryset(self):
        return super().get_queryset()

    def create_user(self, phone, tenant=None, password=None, **extra_fields):
        if not phone:
            raise ValueError('The Phone number must be set')
        
        username = f"{tenant.slug}_{phone}" if tenant else f"global_{phone}"
        user = self.model(username=username, phone=phone, tenant=tenant, **extra_fields)
        if password:
            user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, phone, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', User.Role.PLATFORM_ADMIN)
        return self.create_user(phone, password=password, **extra_fields)

class User(AbstractBaseUser, PermissionsMixin, UUIDModel):
    class Role(models.TextChoices):
        OWNER = 'owner', 'Owner'
        MANAGER = 'manager', 'Manager'
        DISPATCHER = 'dispatcher', 'Dispatcher'
        ACCOUNTANT = 'accountant', 'Accountant'
        DRIVER = 'driver', 'Driver'
        SELLER = 'seller', 'Seller'
        PLATFORM_ADMIN = 'platform_admin', 'Platform Admin'

    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, null=True, blank=True)
    seller_link = models.ForeignKey('sellers.SellerLink', on_delete=models.SET_NULL, null=True, blank=True)
    role = models.CharField(max_length=20, choices=Role.choices)
    
    username = models.CharField(max_length=255, unique=True)
    phone = models.CharField(max_length=20)
    pin_hash = models.CharField(max_length=128, null=True, blank=True)
    email = models.EmailField(null=True, blank=True)
    
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    last_seen_at = models.DateTimeField(null=True, blank=True)
    locale = models.CharField(max_length=2, choices=[('fr', 'French'), ('ar', 'Arabic'), ('en', 'English')], default='fr')

    objects = UserManager()
    tenant_objects = TenantManager()

    USERNAME_FIELD = 'username'
    REQUIRED_FIELDS = ['phone']

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['tenant', 'phone'], name='unique_tenant_phone'),
            models.UniqueConstraint(fields=['phone'], condition=models.Q(tenant__isnull=True), name='unique_global_phone')
        ]

    def __str__(self):
        return f"{self.phone} ({self.tenant.slug if self.tenant else 'Global'})"
