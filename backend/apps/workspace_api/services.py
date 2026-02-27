from .models import (
    ActivityLogEntry,
    Client,
    ClientDocument,
    ClientProfile,
    ClientTask,
    Lawyer,
    Region,
    WorkspaceAccount,
)
from .policies import WorkspaceAccessPolicy
from .sample_data import WORKSPACE_BOOTSTRAP

WORKSPACE_SHELL = {
    "clients": {
        "title": "Clients",
        "text": "Workspace bootstrap loaded from Django database.",
    },
    "lawyers": {
        "title": "Lawyers",
        "text": "Lawyers board loaded from Django database.",
    },
}

CLIENT_STATUSES = {
    "newDeal": {"label": "New deal", "tone": "new"},
    "collectingDocs": {"label": "Collecting documents", "tone": "collecting"},
    "preparingForAuthorities": {"label": "Preparing documents for authorities", "tone": "authorities"},
    "underReview": {"label": "Documents under review", "tone": "review"},
    "preparingForCourt": {"label": "Preparing documents for court", "tone": "courtPrep"},
    "inCourt": {"label": "Court process", "tone": "court"},
    "terminated": {"label": "Contract terminated", "tone": "terminated"},
    "completed": {"label": "Got apartment", "tone": "completed"},
}


def format_document_size(size_in_bytes):
    if not size_in_bytes:
        return ""

    if size_in_bytes < 1024 * 1024:
        return f"{max(1, round(size_in_bytes / 1024))} КБ"

    return f"{size_in_bytes / (1024 * 1024):.1f} МБ"


def get_document_file_size(document):
    file_field = getattr(document, "file", None)
    if not file_field or not getattr(file_field, "name", ""):
        return 0

    return getattr(file_field, "size", 0)


def get_document_source_url(document):
    file_field = getattr(document, "file", None)
    if not file_field or not getattr(file_field, "name", ""):
        return ""

    if isinstance(document, ClientDocument):
        return f"/api/workspace/clients/documents/{document.id}/download"

    return f"/api/workspace/regions/documents/{document.id}/download"


def get_workspace_regions():
    return list(Region.objects.prefetch_related("courts", "documents").all())


def get_workspace_account(user=None):
    if user and user.is_authenticated:
        account = getattr(user, "workspace_account", None)
        if account is not None:
            return account

    defaults = WORKSPACE_BOOTSTRAP.get("account", {})
    account, _ = WorkspaceAccount.objects.get_or_create(
        id=defaults.get("id", "workspace-account-main"),
        defaults={
            "name": defaults.get("name", ""),
            "role": defaults.get("role", ""),
            "email": defaults.get("email", ""),
            "avatar_url": defaults.get("avatarUrl", ""),
            "assigned_region_id": defaults.get("assignedRegionIdent") or None,
        },
    )
    return account


def get_workspace_lawyers():
    return list(Lawyer.objects.prefetch_related("regions", "subordinates").all())


def get_workspace_clients():
    return list(
        Client.objects.select_related("region")
        .prefetch_related("documents")
        .all()
    )


def get_client_profile_map(clients):
    return {
        profile.client_id: profile
        for profile in ClientProfile.objects.select_related("lawyer").filter(client__in=clients)
    }


def get_workspace_tasks():
    return list(ClientTask.objects.select_related("client").all())


def get_workspace_activity_log():
    return list(ActivityLogEntry.objects.all())


def serialize_workspace_account(account):
    assigned_region = getattr(account, "assigned_region", None)
    return {
        "name": account.name,
        "role": account.role,
        "email": account.email,
        "avatarUrl": account.avatar_url,
        "assignedRegionIdent": assigned_region.ident if assigned_region else "",
        "assignedRegionName": assigned_region.name if assigned_region else "",
    }


def serialize_region_court_directory(regions):
    directory = {}

    for region in regions:
        courts = [
            {
                "id": court.id,
                "name": court.name,
                "address": court.address,
                "tone": court.tone,
                "note": court.note,
                "sourceUrl": court.source_url,
                "isPendingCreate": court.is_pending_create,
            }
            for court in region.courts.all()
        ]
        if courts:
            directory[region.ident] = {
                "regionName": region.name,
                "courts": courts,
            }

    return directory


def serialize_region_document_directory(regions):
    directory = {}

    for region in regions:
        documents = [
            {
                "id": document.id,
                "name": document.name,
                "category": document.category,
                "updatedAt": document.updated_at.isoformat(),
                "sizeLabel": format_document_size(get_document_file_size(document)),
                "sourceUrl": get_document_source_url(document),
            }
            for document in region.documents.all()
        ]
        if documents:
            directory[region.ident] = {
                "regionName": region.name,
                "documents": documents,
            }

    return directory


def serialize_client_profile_directory(clients, profile_by_client_id):
    return {
        client.id: {
            "avatarUrl": (profile.avatar_url if profile else ""),
            "lawyerId": (profile.lawyer_id if profile else "") or "",
            "telegram": (profile.telegram if profile else ""),
            "vk": (profile.vk if profile else ""),
        }
        for client in clients
        for profile in [profile_by_client_id.get(client.id)]
    }


def serialize_client_document_directory(clients):
    return {
        client.id: {
            "documents": [
                {
                    "id": document.id,
                    "name": document.name,
                    "category": document.category,
                    "updatedAt": document.updated_at.isoformat(),
                    "sizeLabel": format_document_size(get_document_file_size(document)),
                    "sourceUrl": get_document_source_url(document),
                }
                for document in client.documents.all()
            ]
        }
        for client in clients
    }


def serialize_task_attachments(attachments):
    return [
        {
            "id": str(attachment.get("id") or "").strip(),
            "name": str(attachment.get("name") or "").strip(),
            "category": str(attachment.get("category") or "").strip(),
            "updatedAt": str(attachment.get("updatedAt") or "").strip(),
            "sizeLabel": str(attachment.get("sizeLabel") or "").strip(),
            "sourceUrl": str(attachment.get("sourceUrl") or "").strip(),
        }
        for attachment in (attachments or [])
        if isinstance(attachment, dict)
    ]


def serialize_tasks(tasks):
    serialized = [
        {
            "id": task.id,
            "clientId": task.client_id,
            "title": task.title,
            "description": task.description,
            "dueDate": task.due_date.isoformat(),
            "createdAt": task.created_at.isoformat(),
            "updatedAt": task.updated_at.isoformat(),
            "isCompleted": task.is_completed,
            "completedAt": task.completed_at.isoformat() if task.completed_at else "",
            "attachments": serialize_task_attachments(task.attachments),
        }
        for task in tasks
    ]
    serialized.sort(key=lambda task: str(task.get("title") or ""))
    serialized.sort(key=lambda task: str(task.get("updatedAt") or ""), reverse=True)
    serialized.sort(key=lambda task: str(task.get("dueDate") or ""))
    return serialized


def serialize_activity_log(entries):
    return [
        {
            "id": entry.id,
            "kind": entry.kind,
            "summary": entry.summary,
            "details": entry.details,
            "actorName": entry.actor_name,
            "actorRole": entry.actor_role,
            "targetLawyerId": entry.target_lawyer_id,
            "targetClientId": entry.target_client_id,
            "relatedLawyerIds": list(entry.related_lawyer_ids or []),
            "createdAt": entry.created_at.isoformat(),
        }
        for entry in entries
    ]


def serialize_lawyers(lawyers):
    return sorted(
        [
            {
                "id": lawyer.id,
                "fullName": lawyer.full_name,
                "email": lawyer.email,
                "avatarUrl": lawyer.avatar_url,
                "isRegional": lawyer.is_regional,
                "regionIdents": [region.ident for region in lawyer.regions.all()],
                "subordinateIds": [
                    subordinate.id for subordinate in lawyer.subordinates.all()
                ],
            }
            for lawyer in lawyers
        ],
        key=lambda lawyer: (
            str(lawyer.get("fullName") or ""),
            str(lawyer.get("email") or ""),
        ),
    )


def serialize_clients(clients):
    serialized = [
        {
            "id": client.id,
            "fullName": client.full_name,
            "phone": client.phone,
            "email": client.email,
            "regionName": client.region.name if client.region else "",
            "regionIdent": client.region_id or "",
            "city": client.city,
            "createdAt": client.created_at.isoformat(),
            "statusKey": client.status_key,
        }
        for client in clients
    ]
    serialized.sort(key=lambda client: (str(client.get("fullName") or ""), str(client.get("id") or "")))
    serialized.sort(key=lambda client: str(client.get("createdAt") or ""), reverse=True)
    return serialized


def build_workspace_payload(user=None):
    policy = WorkspaceAccessPolicy.from_user(user)
    account = get_workspace_account(user)
    regions = list(policy.visible_regions())
    lawyers = list(policy.visible_lawyers())
    clients = list(policy.visible_clients())
    tasks = list(policy.visible_tasks(clients))
    activity_log = list(policy.visible_activity_log(clients))
    profile_by_client_id = get_client_profile_map(clients)

    return {
        "account": serialize_workspace_account(account),
        "capabilities": policy.capabilities(),
        "workspace": dict(WORKSPACE_SHELL),
        "clientStatuses": dict(CLIENT_STATUSES),
        "lawyers": serialize_lawyers(lawyers),
        "clients": serialize_clients(clients),
        "regionCourtDirectory": serialize_region_court_directory(regions),
        "regionDocumentDirectory": serialize_region_document_directory(regions),
        "clientProfileDirectory": serialize_client_profile_directory(clients, profile_by_client_id),
        "clientDocumentDirectory": serialize_client_document_directory(clients),
        "tasks": serialize_tasks(tasks),
        "activityLog": serialize_activity_log(activity_log),
    }


def get_workspace_bootstrap_payload(user=None):
    return build_workspace_payload(user)


def _paginate_queryset(queryset, *, limit=50, offset=0):
    normalized_limit = max(1, min(int(limit or 50), 100))
    normalized_offset = max(0, int(offset or 0))
    total = queryset.count()
    return (
        list(queryset[normalized_offset:normalized_offset + normalized_limit]),
        {
            "total": total,
            "limit": normalized_limit,
            "offset": normalized_offset,
        },
    )


def _visible_clients_for_ids(policy, client_ids=None):
    queryset = policy.visible_clients()
    normalized_ids = [
        str(client_id or "").strip()
        for client_id in (client_ids or [])
        if str(client_id or "").strip()
    ]
    if normalized_ids:
        queryset = queryset.filter(id__in=normalized_ids)
    return queryset


def _visible_regions_for_idents(policy, region_idents=None):
    queryset = policy.visible_regions()
    normalized_idents = [
        str(region_ident or "").strip()
        for region_ident in (region_idents or [])
        if str(region_ident or "").strip()
    ]
    if normalized_idents:
        queryset = queryset.filter(ident__in=normalized_idents)
    return queryset


def build_workspace_shell_payload(user=None):
    policy = WorkspaceAccessPolicy.from_user(user)
    account = get_workspace_account(user)
    return {
        "account": serialize_workspace_account(account),
        "capabilities": policy.capabilities(),
        "workspace": dict(WORKSPACE_SHELL),
        "clientStatuses": dict(CLIENT_STATUSES),
    }


def build_workspace_clients_list_payload(user=None, *, limit=50, offset=0):
    policy = WorkspaceAccessPolicy.from_user(user)
    queryset = policy.visible_clients().order_by("-created_at", "id")
    clients, pagination = _paginate_queryset(queryset, limit=limit, offset=offset)
    return {
        "items": serialize_clients(clients),
        **pagination,
    }


def build_workspace_lawyers_list_payload(user=None, *, limit=50, offset=0):
    policy = WorkspaceAccessPolicy.from_user(user)
    queryset = policy.visible_lawyers().order_by("email", "id")
    lawyers, pagination = _paginate_queryset(queryset, limit=limit, offset=offset)
    return {
        "items": serialize_lawyers(lawyers),
        **pagination,
    }


def build_workspace_client_profiles_payload(user=None, *, client_ids=None):
    policy = WorkspaceAccessPolicy.from_user(user)
    clients = list(_visible_clients_for_ids(policy, client_ids))
    profile_by_client_id = get_client_profile_map(clients)
    return {
        "clientProfileDirectory": serialize_client_profile_directory(
            clients,
            profile_by_client_id,
        )
    }


def build_workspace_client_documents_payload(user=None, *, client_ids=None):
    policy = WorkspaceAccessPolicy.from_user(user)
    clients = list(_visible_clients_for_ids(policy, client_ids))
    return {
        "clientDocumentDirectory": serialize_client_document_directory(clients)
    }


def build_workspace_region_courts_payload(user=None, *, region_idents=None):
    policy = WorkspaceAccessPolicy.from_user(user)
    regions = list(_visible_regions_for_idents(policy, region_idents))
    return {
        "regionCourtDirectory": serialize_region_court_directory(regions)
    }


def build_workspace_region_documents_payload(user=None, *, region_idents=None):
    policy = WorkspaceAccessPolicy.from_user(user)
    regions = list(_visible_regions_for_idents(policy, region_idents))
    return {
        "regionDocumentDirectory": serialize_region_document_directory(regions)
    }


def build_workspace_tasks_range_payload(
    user=None,
    *,
    date_from=None,
    date_to=None,
    limit=100,
    offset=0,
):
    policy = WorkspaceAccessPolicy.from_user(user)
    clients = list(policy.visible_clients())
    queryset = policy.visible_tasks(clients).order_by("due_date", "-updated_at", "id")

    if date_from:
        queryset = queryset.filter(due_date__gte=date_from)
    if date_to:
        queryset = queryset.filter(due_date__lte=date_to)

    tasks, pagination = _paginate_queryset(queryset, limit=limit, offset=offset)
    return {
        "items": serialize_tasks(tasks),
        "dateFrom": date_from.isoformat() if date_from else "",
        "dateTo": date_to.isoformat() if date_to else "",
        **pagination,
    }


def build_workspace_activity_list_payload(user=None, *, limit=50, offset=0):
    policy = WorkspaceAccessPolicy.from_user(user)
    clients = list(policy.visible_clients())
    queryset = policy.visible_activity_log(clients).order_by("-created_at", "-id")
    entries, pagination = _paginate_queryset(queryset, limit=limit, offset=offset)
    return {
        "items": serialize_activity_log(entries),
        **pagination,
    }
