from django.db import models
# from .middleware import get_current_organization
from organizations.models import Organization
from django.utils import timezone

from contextvars import ContextVar

# Define the global context variable with a default of None
_current_organization = ContextVar('current_organization', default=None)

def get_current_organization() -> Organization:
    """Returns the organization for the current active request."""
    return _current_organization.get()

def set_current_organization(organization: Organization):
    """Sets the organization for the current active request."""
    return _current_organization.set(organization)

def reset_current_organization(token):
    """Resets the organization context (used for cleanup)."""
    _current_organization.reset(token)

class TenantManager(models.Manager):
    def get_queryset(self):
        qs = super().get_queryset()
        org = get_current_organization()
        if org:
            return qs.filter(organization=org)
        return qs

class TenantAwareModel(models.Model):
    """
    Base model for all organization-aware models.
    Includes organization link and timestamps.
    """
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name='%(class)s_set')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = TenantManager()

    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        # Always check if organization is missing
        if not self.organization_id:
            org = get_current_organization()
            if org:
                # Assuming the field is named 'organization'
                self.organization = org
            else:
                from django.core.exceptions import ValidationError
                raise ValidationError(f"Cannot save {self._meta.verbose_name}: No active organization found for the current user.")
        super().save(*args, **kwargs)
