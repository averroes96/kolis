import threading

_thread_locals = threading.local()

def get_current_tenant():
    return getattr(_thread_locals, 'tenant', None)

class TenantMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        from tenants.models import Tenant
        from django.db import connection
        
        host = request.get_host().split(':')[0]
        slug = host.split('.')[0]
        
        tenant = Tenant.objects.filter(slug=slug).first()
        
        from django.conf import settings
        if not tenant and settings.DEBUG:
            tenant = Tenant.objects.first()
            
        _thread_locals.tenant = tenant
        request.tenant = tenant

        # Set Postgres RLS session variable only if using Postgres
        if tenant and connection.vendor == 'postgresql':
            with connection.cursor() as cursor:
                cursor.execute("SET LOCAL app.current_tenant = %s", [str(tenant.id)])

        response = self.get_response(request)
        
        _thread_locals.tenant = None
        return response
