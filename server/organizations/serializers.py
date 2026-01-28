from rest_framework import serializers
from dj_rest_auth.serializers import UserDetailsSerializer
from .models import Organization, UserProfile

class OrganizationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Organization
        fields = ['id', 'name', 'address', 'tax_id']

class CustomUserDetailsSerializer(UserDetailsSerializer):
    organization = serializers.SerializerMethodField()

    class Meta(UserDetailsSerializer.Meta):
        fields = UserDetailsSerializer.Meta.fields + ('organization',)

    def get_organization(self, user):
        try:
            if hasattr(user, 'profile') and user.profile.organization:
                return OrganizationSerializer(user.profile.organization).data
        except Exception:
            pass
        return None
