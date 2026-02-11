from datetime import date, datetime, time

from django.contrib.auth import get_user_model
from django.utils.dateparse import parse_datetime
from django.utils import timezone

from django.db import transaction

from apps.auth_api.models import UserRoleProfile

from .models import (
    ActivityLogEntry,
    Client,
    ClientDocument,
    ClientProfile,
    ClientTask,
    Lawyer,
    Region,
    RegionCourt,
    RegionDocument,
    WorkspaceAccount,
)
from .sample_data import WORKSPACE_BOOTSTRAP


def _parse_date(value):
    return date.fromisoformat(str(value))


def _parse_datetime(value):
    parsed = parse_datetime(str(value))
    if parsed is None:
        return timezone.make_aware(
            datetime.combine(_parse_date(value), time.min),
            timezone.get_current_timezone(),
        )
    return parsed


@transaction.atomic
def seed_demo_workspace(reset=False):
    if reset:
        ActivityLogEntry.objects.all().delete()
        ClientTask.objects.all().delete()
        ClientDocument.objects.all().delete()
        RegionDocument.objects.all().delete()
        RegionCourt.objects.all().delete()
        ClientProfile.objects.all().delete()
        Client.objects.all().delete()
        Lawyer.objects.all().delete()
        WorkspaceAccount.objects.all().delete()
        Region.objects.all().delete()

    region_payloads = {}
    for client_payload in WORKSPACE_BOOTSTRAP.get("clients", []):
        region_payloads.setdefault(
            client_payload["regionIdent"],
            {
                "ident": client_payload["regionIdent"],
                "name": client_payload["regionName"],
            },
        )

    for ident, bucket in WORKSPACE_BOOTSTRAP.get("regionCourtDirectory", {}).items():
        region_payloads.setdefault(ident, {"ident": ident, "name": bucket["regionName"]})

    for ident, bucket in WORKSPACE_BOOTSTRAP.get("regionDocumentDirectory", {}).items():
        region_payloads.setdefault(ident, {"ident": ident, "name": bucket["regionName"]})

    for region_payload in region_payloads.values():
        Region.objects.update_or_create(
            ident=region_payload["ident"],
            defaults={"name": region_payload["name"]},
        )

    account_payload = WORKSPACE_BOOTSTRAP.get("account", {})
    User = get_user_model()
    chief_email = account_payload.get("email", "demo@ikucrm.local")
    chief_user, _ = User.objects.update_or_create(
        username=chief_email,
        defaults={
            "email": chief_email,
            "first_name": account_payload.get("name", ""),
            "is_active": True,
            "is_staff": True,
        },
    )
    chief_user.set_password("demo123")
    chief_user.save(update_fields=["password"])
    UserRoleProfile.objects.update_or_create(
        user=chief_user,
        defaults={
            "role": UserRoleProfile.ROLE_CHIEF,
            "lawyer": None,
            "is_active": True,
        },
    )

    WorkspaceAccount.objects.update_or_create(
        id=account_payload.get("id", "workspace-account-main"),
        defaults={
            "user": chief_user,
            "name": account_payload.get("name", ""),
            "role": account_payload.get("role", ""),
            "email": account_payload.get("email", ""),
            "avatar_url": account_payload.get("avatarUrl", ""),
            "assigned_region_id": account_payload.get("assignedRegionIdent") or None,
        },
    )

    for lawyer_payload in WORKSPACE_BOOTSTRAP.get("lawyers", []):
        Lawyer.objects.update_or_create(
            id=lawyer_payload["id"],
            defaults={
                "full_name": lawyer_payload["fullName"],
                "email": lawyer_payload["email"],
                "avatar_url": lawyer_payload.get("avatarUrl", ""),
                "is_regional": lawyer_payload.get("isRegional", False),
            },
        )

    for lawyer_payload in WORKSPACE_BOOTSTRAP.get("lawyers", []):
        lawyer = Lawyer.objects.get(pk=lawyer_payload["id"])
        lawyer.regions.set(
            Region.objects.filter(ident__in=lawyer_payload.get("regionIdents", []))
        )

    for lawyer_payload in WORKSPACE_BOOTSTRAP.get("lawyers", []):
        lawyer = Lawyer.objects.get(pk=lawyer_payload["id"])
        lawyer.subordinates.set(
            Lawyer.objects.filter(pk__in=lawyer_payload.get("subordinateIds", []))
        )

    for client_payload in WORKSPACE_BOOTSTRAP.get("clients", []):
        Client.objects.update_or_create(
            id=client_payload["id"],
            defaults={
                "full_name": client_payload["fullName"],
                "phone": client_payload["phone"],
                "email": client_payload["email"],
                "region_id": client_payload["regionIdent"],
                "city": client_payload["city"],
                "created_at": _parse_date(client_payload["createdAt"]),
                "status_key": client_payload["statusKey"],
            },
        )

    for client_id, profile_payload in WORKSPACE_BOOTSTRAP.get("clientProfileDirectory", {}).items():
        ClientProfile.objects.update_or_create(
            client_id=client_id,
            defaults={
                "avatar_url": profile_payload.get("avatarUrl", ""),
                "lawyer_id": profile_payload.get("lawyerId") or None,
                "telegram": profile_payload.get("telegram", ""),
                "vk": profile_payload.get("vk", ""),
            },
        )

    for region in Region.objects.all():
        region.courts.all().delete()
        region.documents.all().delete()

    for client in Client.objects.all():
        client.documents.all().delete()

    for ident, bucket in WORKSPACE_BOOTSTRAP.get("regionCourtDirectory", {}).items():
        for court_payload in bucket.get("courts", []):
            RegionCourt.objects.update_or_create(
                id=court_payload["id"],
                defaults={
                    "region_id": ident,
                    "name": court_payload["name"],
                    "address": court_payload.get("address", ""),
                    "tone": court_payload.get("tone", ""),
                    "note": court_payload.get("note", ""),
                    "source_url": court_payload.get("sourceUrl", ""),
                    "is_pending_create": court_payload.get("isPendingCreate", False),
                },
            )

    for ident, bucket in WORKSPACE_BOOTSTRAP.get("regionDocumentDirectory", {}).items():
        for document_payload in bucket.get("documents", []):
            RegionDocument.objects.update_or_create(
                id=document_payload["id"],
                defaults={
                    "region_id": ident,
                    "name": document_payload["name"],
                    "category": document_payload.get("category", ""),
                    "updated_at": _parse_date(document_payload["updatedAt"]),
                },
            )

    for client_id, bucket in WORKSPACE_BOOTSTRAP.get("clientDocumentDirectory", {}).items():
        for document_payload in bucket.get("documents", []):
            ClientDocument.objects.update_or_create(
                id=document_payload["id"],
                defaults={
                    "client_id": client_id,
                    "name": document_payload["name"],
                    "category": document_payload.get("category", ""),
                    "updated_at": _parse_date(document_payload["updatedAt"]),
                },
            )

    for task_payload in WORKSPACE_BOOTSTRAP.get("tasks", []):
        created_at_value = task_payload.get("createdAt") or task_payload.get("updatedAt") or task_payload["dueDate"]
        updated_at_value = task_payload.get("updatedAt") or task_payload["dueDate"]
        ClientTask.objects.update_or_create(
            id=task_payload["id"],
            defaults={
                "client_id": task_payload["clientId"],
                "title": task_payload["title"],
                "description": task_payload.get("description", ""),
                "due_date": _parse_date(task_payload["dueDate"]),
                "created_at": _parse_datetime(created_at_value).date(),
                "updated_at": _parse_datetime(updated_at_value).date(),
                "attachments": task_payload.get("attachments", []),
            },
        )

    for activity_payload in WORKSPACE_BOOTSTRAP.get("activityLog", []):
        ActivityLogEntry.objects.update_or_create(
            id=activity_payload["id"],
            defaults={
                "kind": activity_payload["kind"],
                "summary": activity_payload["summary"],
                "details": activity_payload.get("details", ""),
                "actor_name": activity_payload.get("actorName", ""),
                "actor_role": activity_payload.get("actorRole", ""),
                "target_lawyer_id": activity_payload.get("targetLawyerId", ""),
                "target_client_id": activity_payload.get("targetClientId", ""),
                "related_lawyer_ids": activity_payload.get("relatedLawyerIds", []),
                "created_at": _parse_datetime(activity_payload["createdAt"]),
            },
        )

    return {
        "regions": Region.objects.count(),
        "lawyers": Lawyer.objects.count(),
        "clients": Client.objects.count(),
        "tasks": ClientTask.objects.count(),
        "activityLog": ActivityLogEntry.objects.count(),
    }
