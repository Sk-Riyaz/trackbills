from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from .models import Organization, UserProfile
from .serializers import OrganizationSerializer

class OrganizationViewSet(viewsets.ModelViewSet):
    """
    API endpoint that allows organizations to be viewed or created.
    """
    serializer_class = OrganizationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        # Only return the organization associated with the user
        if hasattr(self.request.user, 'profile') and self.request.user.profile.organization:
            return Organization.objects.filter(id=self.request.user.profile.organization.id)
        return Organization.objects.none()

    def create(self, request, *args, **kwargs):
        # Check if user already has an organization
        if hasattr(request.user, 'profile') and request.user.profile.organization:
            return Response(
                {"detail": "User already has an organization."},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        organization = serializer.save()

        # Link organization to user profile
        profile, created = UserProfile.objects.get_or_create(user=request.user)
        profile.organization = organization
        profile.save()

        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)
