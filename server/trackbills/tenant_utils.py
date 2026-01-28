from django.db import models
from .middleware import get_current_organization

class TenantManager(models.Manager):
    def get_queryset(self):
        qs = super().get_queryset()
        org = get_current_organization()
        if org:
            return qs.filter(organization=org)
        return qs

class TenantAwareModelMixin(models.Model):
    class Meta:
        abstract = True
        
    # We don't override objects here because the model needs to explicitly define it
    # objects = TenantManager() 
    
    def save(self, *args, **kwargs):
        if not hasattr(self, 'organization_id') or not self.organization_id:
            org = get_current_organization()
            if org:
                # Assuming the field is named 'organization'
                self.organization = org
        super().save(*args, **kwargs)
