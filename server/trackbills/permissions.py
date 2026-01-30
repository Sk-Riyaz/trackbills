from rest_framework.permissions import BasePermission
from .tenant_utils import set_current_organization


class TenantContextPermission(BasePermission):
    """
    Sets the tenant context based on the authenticated user.
    This runs AFTER authentication but BEFORE the view code.
    """

    def has_permission(self, request, view):
        # request.user is already populated by DRF Authentication
        if request.user and request.user.is_authenticated:
            try:
                # Assuming OneToOne or ForeignKey from UserProfile -> Organization
                # Use select_related in your User/Profile query to prevent N+1 here
                profile = getattr(request.user, 'profile', None)
                if profile and profile.organization:
                    request.org_context_token = set_current_organization(profile.organization)
                else:
                    set_current_organization(None)
            except Exception:
                set_current_organization(None)

        # We return True because we aren't denying access, just setting context.
        # Combine with IsAuthenticated in the view.
        return True
