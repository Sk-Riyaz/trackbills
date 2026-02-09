from django.db import models
from django.contrib.auth.models import User
from django.db.models.functions import Lower


class Organization(models.Model):
    name = models.CharField(max_length=255)
    address = models.TextField(blank=True)
    tax_id = models.CharField(max_length=50, blank=True, help_text="GSTIN or Tax ID")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "organizations"
        constraints = [
            models.UniqueConstraint(
                Lower("name"),
                name="unique_organization_name_case_insensitive",
                violation_error_message="An organization with this name already exists.",
            )
        ]

    def __str__(self):
        return self.name


class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    organization = models.ForeignKey(
        Organization,
        on_delete=models.SET_NULL,
        related_name="members",
        null=True,
        blank=True,
    )

    class Meta:
        db_table = "user_profile"

    def __str__(self):
        return f"{self.user.username} - {self.organization.name}"
