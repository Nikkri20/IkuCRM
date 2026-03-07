from django.db import transaction
from django.utils import timezone

from ..models import Client, ClientDocument, ClientProfile
from .activity import create_workspace_activity_log_entry
from .common import (
    build_workspace_mutation_patch,
    next_client_id,
    parse_document_date,
    resolve_optional_lawyer,
    resolve_region,
)


@transaction.atomic
def create_client_from_payload(payload):
    draft = payload.get("draft") or {}
    client_id = str(payload.get("clientId") or "").strip() or next_client_id()
    lawyer = resolve_optional_lawyer(draft.get("lawyerId"))
    region = resolve_region(draft.get("regionIdent"), draft.get("regionName"))

    client = Client.objects.create(
        id=client_id,
        full_name=str(draft.get("fullName") or "").strip(),
        phone=str(draft.get("phone") or "").strip(),
        email=str(draft.get("email") or "").strip(),
        region=region,
        city=str(draft.get("city") or "").strip(),
        created_at=timezone.now().date(),
        status_key=(
            str(draft.get("statusKey") or Client.STATUS_NEW_DEAL).strip()
            or Client.STATUS_NEW_DEAL
        ),
    )

    ClientProfile.objects.create(
        client=client,
        avatar_url=str(payload.get("avatarUrl") or "").strip(),
        lawyer=lawyer,
        telegram=str(draft.get("telegram") or "").strip(),
        vk=str(draft.get("vk") or "").strip(),
    )

    for index, document_payload in enumerate(payload.get("documents") or []):
        ClientDocument.objects.create(
            id=str(document_payload.get("id") or f"{client_id}-document-{index + 1}"),
            client=client,
            name=str(document_payload.get("name") or "").strip(),
            category=str(document_payload.get("category") or "").strip(),
            updated_at=parse_document_date(document_payload.get("updatedAt")),
        )

    return build_workspace_mutation_patch(
        "clients",
        "clientProfileDirectory",
        "clientDocumentDirectory",
        createdClientId=client.id,
    )


@transaction.atomic
def update_client_profile_from_payload(payload):
    draft = payload.get("draft") or {}
    client = Client.objects.select_related("region").get(pk=payload["clientId"])
    client.full_name = str(draft.get("fullName") or "").strip()
    client.phone = str(draft.get("phone") or "").strip()
    client.email = str(draft.get("email") or "").strip()
    client.city = str(draft.get("city") or "").strip()
    client.status_key = (
        str(draft.get("statusKey") or client.status_key).strip() or client.status_key
    )
    client.save()

    profile, _ = ClientProfile.objects.get_or_create(client=client)
    profile.avatar_url = str(payload.get("avatarUrl") or "").strip()
    profile.telegram = str(draft.get("telegram") or "").strip()
    profile.vk = str(draft.get("vk") or "").strip()
    profile.save()

    return build_workspace_mutation_patch("clients", "clientProfileDirectory")


@transaction.atomic
def delete_client_from_payload(payload):
    Client.objects.filter(pk=payload["clientId"]).delete()
    return build_workspace_mutation_patch(
        "clients",
        "clientProfileDirectory",
        "clientDocumentDirectory",
        "tasks",
    )


@transaction.atomic
def update_client_lawyer_from_payload(payload):
    client = Client.objects.get(pk=payload["clientId"])
    profile, _ = ClientProfile.objects.get_or_create(client=client)
    profile.lawyer = resolve_optional_lawyer(payload.get("lawyerId"))
    profile.save(update_fields=["lawyer"])

    related_lawyer_id = profile.lawyer_id or ""
    lawyer_name = profile.lawyer.full_name if profile.lawyer_id else "No lawyer"
    create_workspace_activity_log_entry(
        "client_lawyer_updated",
        f"Assigned lawyer '{lawyer_name}'",
        f"Updated assigned lawyer for client {client.full_name}.",
        target_client_id=client.id,
        target_lawyer_id=related_lawyer_id,
        related_lawyer_ids=[related_lawyer_id] if related_lawyer_id else [],
    )

    return build_workspace_mutation_patch("clientProfileDirectory", "activityLog")

