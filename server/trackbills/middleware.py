from django.utils.deprecation import MiddlewareMixin
from .tenant_utils import set_current_organization


# _thread_locals = threading.local()

# def get_current_organization():
#     return getattr(_thread_locals, 'organization', None)

# def set_current_organization(organization):
#     _thread_locals.organization = organization
#
# from rest_framework.authentication import TokenAuthentication

# class TenantMiddleware(MiddlewareMixin):
#     def process_request(self, request):
#         user = request.user
#
#         # If not authenticated via Session, try Token Auth manually
#         if not user.is_authenticated:
#             try:
#                 auth = TokenAuthentication()
#                 # authenticate returns (user, token) or None
#                 auth_result = auth.authenticate(request)
#                 if auth_result:
#                    user, _ = auth_result
#                    request.user = user # Set it on request for downstream usage
#             except Exception:
#                 pass
#
#         if user.is_authenticated:
#             try:
#                 if hasattr(user, 'profile'):
#                     organization = user.profile.organization
#                     if organization:
#                         set_current_organization(organization)
#                         request.organization = organization
#                         # print(f"DEBUG: TenantMiddleware set org to {organization.name} for user {user.username}")
#                     else:
#                         set_current_organization(None)
#                         request.organization = None
#                 else:
#                     set_current_organization(None)
#                     request.organization = None
#             except Exception as e:
#                 print(f"ERROR: TenantMiddleware exception: {e}")
#                 set_current_organization(None)
#                 request.organization = None
#         else:
#             # Clear it for unauthenticated requests
#             set_current_organization(None)
#             request.organization = None

class TenantContextCleanupMiddleware(MiddlewareMixin):
    """
    Ensures the contextvar is cleared at the end of the request
    to prevent data leaking between requests in the same thread.
    """
    def process_response(self, request, response):
        # Wipe the state clean
        set_current_organization(None)
        return response

    def process_exception(self, request, exception):
        # Ensure cleanup happens even on crashes
        set_current_organization(None)
        return None
