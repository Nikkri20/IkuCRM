from datetime import date

from django.utils import timezone

from ..models import Lawyer, Region
from ..services import build_workspace_payload
from .runtime import get_current_workspace_user


def parse_document_date(value):
    try:
        return date.fromisoformat(str(value))
    except ValueError:
        return timezone.now().date()


def resolve_region(region_ident, region_name):
    normalized_ident = str(region_ident or "").strip()
    normalized_name = str(region_name or "").strip()

    if not normalized_ident:
        return None

    region, _ = Region.objects.get_or_create(
        ident=normalized_ident,
        defaults={"name": normalized_name or normalized_ident},
    )

    if normalized_name and region.name != normalized_name:
        region.name = normalized_name
        region.save(update_fields=["name"])

    return region


def resolve_optional_lawyer(lawyer_id):
    normalized_lawyer_id = str(lawyer_id or "").strip()

    if not normalized_lawyer_id:
        return None

    return Lawyer.objects.get(pk=normalized_lawyer_id)


def next_client_id():
    return f"client-{int(timezone.now().timestamp() * 1000)}"


def next_task_id():
    return f"task-{int(timezone.now().timestamp() * 1000)}"


def next_lawyer_id():
    return f"lawyer-{int(timezone.now().timestamp() * 1000)}"


def next_court_id(region_ident="region"):
    normalized_region = str(region_ident or "region").strip() or "region"
    return f"court-{normalized_region}-{int(timezone.now().timestamp() * 1000)}"


def next_client_document_id(client_id="client"):
    normalized_client_id = str(client_id or "client").strip() or "client"
    return f"{normalized_client_id}-document-{int(timezone.now().timestamp() * 1000)}"


def next_region_document_id(region_ident="region"):
    normalized_region_ident = str(region_ident or "region").strip() or "region"
    return f"{normalized_region_ident}-document-{int(timezone.now().timestamp() * 1000)}"


def format_role_label(role):
    labels = {
        "chief": "Chief",
        "regional_lawyer": "Regional lawyer",
        "lawyer": "Lawyer",
    }
    return labels.get(str(role or "").strip(), str(role or "").strip())


def build_workspace_mutation_patch(*keys, **extras):
    payload = build_workspace_payload(get_current_workspace_user())
    resolved_keys = keys or (
        "clients",
        "clientProfileDirectory",
        "clientDocumentDirectory",
        "tasks",
        "activityLog",
    )
    patch = {
        key: payload[key]
        for key in resolved_keys
        if key in payload
    }

    return {
        **patch,
        **{key: value for key, value in extras.items() if value is not None and value != ""},
    }


def get_workspace_account():
    from ..services import get_workspace_account as resolve_workspace_account

    return resolve_workspace_account(get_current_workspace_user())

