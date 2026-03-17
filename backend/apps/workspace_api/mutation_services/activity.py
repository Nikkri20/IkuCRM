from uuid import uuid4

from django.utils import timezone

from ..models import ActivityLogEntry
from .common import format_role_label
from .runtime import get_current_workspace_user


def _next_activity_id():
    return f"activity-{uuid4().hex}"


def _resolve_activity_actor():
    user = get_current_workspace_user()
    if not user or not user.is_authenticated:
        return {
            "name": "System",
            "role": "System",
        }

    profile = getattr(user, "iku_profile", None)
    role = format_role_label(getattr(profile, "role", ""))

    if getattr(profile, "lawyer", None):
        return {
            "name": profile.lawyer.full_name,
            "role": role,
        }

    account = getattr(user, "workspace_account", None)
    if account:
        return {
            "name": account.name,
            "role": role or account.role,
        }

    display_name = user.get_full_name() or user.get_username()
    return {
        "name": display_name,
        "role": role,
    }


def create_workspace_activity_log_entry(
    kind,
    summary,
    details,
    *,
    target_client_id="",
    target_lawyer_id="",
    related_lawyer_ids=None,
):
    actor = _resolve_activity_actor()
    return ActivityLogEntry.objects.create(
        id=_next_activity_id(),
        kind=kind,
        summary=summary,
        details=details,
        actor_name=actor["name"],
        actor_role=actor["role"],
        target_client_id=str(target_client_id or "").strip(),
        target_lawyer_id=str(target_lawyer_id or "").strip(),
        related_lawyer_ids=[
            lawyer_id
            for lawyer_id in (related_lawyer_ids or [])
            if str(lawyer_id or "").strip()
        ],
        created_at=timezone.now(),
    )

