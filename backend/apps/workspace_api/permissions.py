from rest_framework.permissions import BasePermission

from apps.auth_api.services import is_workspace_user_authenticated


class IsWorkspaceSessionAuthenticated(BasePermission):
    message = "Workspace session is not authenticated."

    def has_permission(self, request, view):
        return is_workspace_user_authenticated(request.user)
