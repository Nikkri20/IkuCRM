from django.db import transaction
from django.utils import timezone

from ..models import Client, ClientTask
from .activity import create_workspace_activity_log_entry
from .common import build_workspace_mutation_patch, next_task_id


def _normalize_task_attachments(items):
    normalized_items = []

    for attachment in items or []:
        if not isinstance(attachment, dict):
            continue

        normalized_items.append(
            {
                "id": str(attachment.get("id") or "").strip(),
                "name": str(attachment.get("name") or "").strip(),
                "category": str(attachment.get("category") or "").strip(),
                "updatedAt": str(
                    attachment.get("updatedAt") or timezone.now().date().isoformat()
                ).strip(),
                "sizeLabel": str(attachment.get("sizeLabel") or "").strip(),
                "sourceUrl": str(attachment.get("sourceUrl") or "").strip(),
            }
        )

    return normalized_items


@transaction.atomic
def create_client_task_from_payload(payload):
    draft = payload.get("draft") or {}
    task_id = str(payload.get("taskId") or "").strip() or next_task_id()
    client = Client.objects.get(pk=payload["clientId"])
    today = timezone.now().date()

    task = ClientTask.objects.create(
        id=task_id,
        client=client,
        title=str(draft.get("title") or "").strip(),
        description=str(draft.get("description") or "").strip(),
        due_date=draft["dueDate"],
        created_at=today,
        updated_at=today,
        attachments=_normalize_task_attachments(draft.get("attachments") or []),
    )

    related_lawyer_id = getattr(getattr(client, "profile", None), "lawyer_id", "") or ""
    create_workspace_activity_log_entry(
        "task_created",
        f"Added task '{task.title or 'Untitled task'}'",
        f"Task created for client {client.full_name}.",
        target_client_id=client.id,
        target_lawyer_id=related_lawyer_id,
        related_lawyer_ids=[related_lawyer_id] if related_lawyer_id else [],
    )

    return build_workspace_mutation_patch("tasks", "activityLog", createdTaskId=task.id)


@transaction.atomic
def update_client_task_from_payload(payload):
    draft = payload.get("draft") or {}
    task = ClientTask.objects.select_related("client").get(pk=payload["taskId"])
    client = Client.objects.get(pk=payload["clientId"])

    task.client = client
    task.title = str(draft.get("title") or "").strip()
    task.description = str(draft.get("description") or "").strip()
    task.due_date = draft["dueDate"]
    task.updated_at = timezone.now().date()
    task.attachments = _normalize_task_attachments(draft.get("attachments") or [])
    task.save()

    related_lawyer_id = getattr(getattr(client, "profile", None), "lawyer_id", "") or ""
    create_workspace_activity_log_entry(
        "task_updated",
        f"Updated task '{task.title or 'Untitled task'}'",
        f"Task updated for client {client.full_name}.",
        target_client_id=client.id,
        target_lawyer_id=related_lawyer_id,
        related_lawyer_ids=[related_lawyer_id] if related_lawyer_id else [],
    )

    return build_workspace_mutation_patch("tasks", "activityLog")


@transaction.atomic
def complete_client_task_from_payload(payload):
    task = ClientTask.objects.select_related("client", "client__profile__lawyer").get(pk=payload["taskId"])
    if task.is_completed:
        return build_workspace_mutation_patch("tasks", "activityLog")
    task.is_completed = True
    task.completed_at = timezone.now()
    task.updated_at = timezone.now().date()
    task.save(update_fields=["is_completed", "completed_at", "updated_at"])

    client = task.client
    related_lawyer_id = client.profile.lawyer_id if hasattr(client, "profile") and client.profile else ""
    create_workspace_activity_log_entry(
        "task_completed",
        f"Completed task '{task.title or 'Untitled task'}'",
        f"Task completed for client {client.full_name}.",
        target_client_id=client.id,
        target_lawyer_id=related_lawyer_id,
        related_lawyer_ids=[related_lawyer_id] if related_lawyer_id else [],
    )

    return build_workspace_mutation_patch("tasks", "activityLog")


@transaction.atomic
def delete_client_task_from_payload(payload):
    task = ClientTask.objects.select_related("client").get(pk=payload["taskId"])
    client = task.client
    task_title = task.title
    related_lawyer_id = getattr(getattr(client, "profile", None), "lawyer_id", "") or ""
    task.delete()

    create_workspace_activity_log_entry(
        "task_deleted",
        f"Deleted task '{task_title or 'Untitled task'}'",
        f"Task deleted for client {client.full_name}.",
        target_client_id=client.id,
        target_lawyer_id=related_lawyer_id,
        related_lawyer_ids=[related_lawyer_id] if related_lawyer_id else [],
    )

    return build_workspace_mutation_patch("tasks", "activityLog")

