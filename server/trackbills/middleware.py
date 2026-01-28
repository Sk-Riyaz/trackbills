
import threading
from django.utils.deprecation import MiddlewareMixin

_thread_locals = threading.local()

def get_current_organization():
    return getattr(_thread_locals, 'organization', None)

def set_current_organization(organization):
    _thread_locals.organization = organization

class TenantMiddleware(MiddlewareMixin):
    def process_request(self, request):
        if request.user.is_authenticated:
            try:
                if hasattr(request.user, 'profile'):
                    organization = request.user.profile.organization
                    set_current_organization(organization)
                    request.organization = organization
                else:
                    set_current_organization(None)
                    request.organization = None
            except Exception:
                set_current_organization(None)
                request.organization = None
        else:
            # Clear it for unauthenticated requests
            set_current_organization(None)
            request.organization = None
