from django.db import transaction
from django.utils import timezone

from ..models import Client, ClientDocument, Region, RegionDocument
from .activity import create_workspace_activity_log_entry
from .common import (
    build_workspace_mutation_patch,
    next_client_document_id,
    next_region_document_id,
)


def _delete_document_file(document):
    file_field = getattr(document, "file", None)
    if file_field:
        file_field.delete(save=False)


@transaction.atomic
def remove_client_document_from_payload(payload):
    if payload.get("isUploaded"):
        return {}

    document = ClientDocument.objects.filter(
        client_id=payload["clientId"],
        pk=payload["documentId"],
    ).select_related("client", "client__profile__lawyer").first()
    if document:
        client = document.client
        document_name = document.name
        related_lawyer_id = getattr(getattr(client, "profile", None), "lawyer_id", "") or ""
        _delete_document_file(document)
        document.delete()
        create_workspace_activity_log_entry(
            "client_document_deleted",
            f"Deleted document '{document_name or 'Document'}'",
            f"Document deleted from client {client.full_name}.",
            target_client_id=client.id,
            target_lawyer_id=related_lawyer_id,
            related_lawyer_ids=[related_lawyer_id] if related_lawyer_id else [],
        )
    return build_workspace_mutation_patch("clientDocumentDirectory", "activityLog")


@transaction.atomic
def remove_region_document_from_payload(payload):
    if payload.get("isUploaded"):
        return {}

    document = RegionDocument.objects.filter(
        region_id=payload["regionIdent"],
        pk=payload["documentId"],
    ).select_related("region").prefetch_related("region__lawyers").first()
    if document:
        region = document.region
        document_name = document.name
        related_lawyer_ids = list(region.lawyers.values_list("id", flat=True))
        _delete_document_file(document)
        document.delete()
        create_workspace_activity_log_entry(
            "region_document_deleted",
            f"Deleted region document '{document_name or 'Document'}'",
            f"Document deleted from region {region.name}.",
            target_lawyer_id=related_lawyer_ids[0] if related_lawyer_ids else "",
            related_lawyer_ids=related_lawyer_ids,
        )
    return build_workspace_mutation_patch("regionDocumentDirectory", "activityLog")


@transaction.atomic
def upload_client_document_from_payload(payload):
    client = Client.objects.select_related("profile__lawyer").get(pk=payload["clientId"])
    uploaded_file = payload["file"]
    category = str(payload.get("category") or "").strip()

    document = ClientDocument.objects.create(
        id=next_client_document_id(client.id),
        client=client,
        name=str(getattr(uploaded_file, "name", "") or "").strip() or "document",
        category=category,
        updated_at=timezone.now().date(),
        file=uploaded_file,
    )
    related_lawyer_id = getattr(getattr(client, "profile", None), "lawyer_id", "") or ""
    create_workspace_activity_log_entry(
        "client_document_uploaded",
        f"Uploaded document '{document.name}'",
        f"Document uploaded for client {client.full_name}.",
        target_client_id=client.id,
        target_lawyer_id=related_lawyer_id,
        related_lawyer_ids=[related_lawyer_id] if related_lawyer_id else [],
    )
    return build_workspace_mutation_patch("clientDocumentDirectory", "activityLog")


@transaction.atomic
def upload_region_document_from_payload(payload):
    region = Region.objects.prefetch_related("lawyers").get(pk=payload["regionIdent"])
    uploaded_file = payload["file"]
    category = str(payload.get("category") or "").strip()

    document = RegionDocument.objects.create(
        id=next_region_document_id(region.ident),
        region=region,
        name=str(getattr(uploaded_file, "name", "") or "").strip() or "document",
        category=category,
        updated_at=timezone.now().date(),
        file=uploaded_file,
    )
    related_lawyer_ids = list(region.lawyers.values_list("id", flat=True))
    create_workspace_activity_log_entry(
        "region_document_uploaded",
        f"Uploaded region document '{document.name}'",
        f"Document uploaded for region {region.name}.",
        target_lawyer_id=related_lawyer_ids[0] if related_lawyer_ids else "",
        related_lawyer_ids=related_lawyer_ids,
    )
    return build_workspace_mutation_patch("regionDocumentDirectory", "activityLog")

