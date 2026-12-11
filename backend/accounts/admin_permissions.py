from rest_framework.permissions import BasePermission


class IsAdminUserRole(BasePermission):
    """
    Allows access only to authenticated users who are superusers, staff,
    or have the 'admin' role assigned.
    """

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        return bool(
            request.user.is_staff
            or request.user.is_superuser
            or getattr(request.user, 'role', '') == 'admin'
        )
