from django.db import transaction

from apps.auth_api.delivery import send_lawyer_account_credentials_email
from apps.auth_api.services import issue_lawyer_account

from ..models import ClientProfile, Lawyer, Region
from .activity import create_workspace_activity_log_entry
from .common import build_workspace_mutation_patch, format_role_label, next_lawyer_id


def _ensure_unique_lawyer_email(email, *, lawyer_id=""):
    normalized_email = str(email or "").strip().lower()
    if not normalized_email:
        raise Lawyer.DoesNotExist("Lawyer email is required")

    queryset = Lawyer.objects.filter(email__iexact=normalized_email)
    if lawyer_id:
        queryset = queryset.exclude(pk=lawyer_id)

    if queryset.exists():
        raise ValueError("Lawyer with this email already exists.")

    return normalized_email


@transaction.atomic
def create_lawyer_from_payload(payload):
    draft = payload.get("draft") or {}
    lawyer_id = str(payload.get("lawyerId") or "").strip() or next_lawyer_id()
    full_name = str(draft.get("fullName") or "").strip() or "New lawyer"
    email = _ensure_unique_lawyer_email(draft.get("email"))
    is_regional = bool(draft.get("isRegional"))
    region_idents = [str(region_ident or "").strip() for region_ident in draft.get("regionIdents") or []]
    region_idents = [region_ident for region_ident in region_idents if region_ident]

    lawyer = Lawyer.objects.create(
        id=lawyer_id,
        full_name=full_name,
        email=email,
        avatar_url=str(payload.get("avatarUrl") or "").strip(),
        is_regional=is_regional,
    )

    if is_regional and region_idents:
        lawyer.regions.set(Region.objects.filter(ident__in=region_idents))

    create_workspace_activity_log_entry(
        "lawyer_created",
        f"Added lawyer '{full_name}'",
        (
            f"Invited regional lawyer {full_name}."
            if is_regional
            else f"Invited lawyer {full_name}."
        ),
        target_lawyer_id=lawyer.id,
        related_lawyer_ids=[lawyer.id],
    )

    return build_workspace_mutation_patch(
        "lawyers",
        "activityLog",
        createdLawyerId=lawyer.id,
        isLawyersBoardOrderDirty=True,
    )


@transaction.atomic
def issue_lawyer_account_from_payload(payload):
    lawyer = Lawyer.objects.get(pk=payload["lawyerId"])
    issued_account = issue_lawyer_account(lawyer, payload.get("role") or "")
    role_label = format_role_label(issued_account["role"])
    delivery = send_lawyer_account_credentials_email(
        email=issued_account["email"],
        temporary_password=issued_account["temporaryPassword"],
        role=role_label,
        lawyer_name=lawyer.full_name,
    )

    create_workspace_activity_log_entry(
        "lawyer_account_issued",
        f"Issued account for '{lawyer.full_name}'",
        f"Created or refreshed {role_label} login credentials for {lawyer.full_name}.",
        target_lawyer_id=lawyer.id,
        related_lawyer_ids=[lawyer.id],
    )

    return build_workspace_mutation_patch(
        "activityLog",
        issuedAccount={
            "lawyerId": issued_account["lawyerId"],
            "email": issued_account["email"],
            "role": issued_account["role"],
            "created": issued_account["created"],
            "delivery": delivery,
        },
    )


@transaction.atomic
def delete_lawyer_from_payload(payload):
    lawyer = Lawyer.objects.filter(pk=payload["lawyerId"]).first()
    if not lawyer:
        return {}

    lawyer_id = lawyer.id
    lawyer_name = lawyer.full_name
    ClientProfile.objects.filter(lawyer_id=lawyer_id).update(lawyer=None)
    lawyer.delete()

    create_workspace_activity_log_entry(
        "lawyer_deleted",
        f"Deleted lawyer '{lawyer_name}'",
        f"Deleted lawyer {lawyer_name} from the team.",
        target_lawyer_id=lawyer_id,
        related_lawyer_ids=[lawyer_id],
    )

    return build_workspace_mutation_patch(
        "lawyers",
        "clientProfileDirectory",
        "activityLog",
        isLawyersBoardOrderDirty=True,
    )


@transaction.atomic
def update_lawyer_regional_status_from_payload(payload):
    lawyer = Lawyer.objects.get(pk=payload["lawyerId"])
    next_is_regional = bool(payload["isRegional"])
    lawyer.is_regional = next_is_regional
    lawyer.save(update_fields=["is_regional"])

    if not next_is_regional:
        lawyer.regions.clear()
        lawyer.subordinates.clear()
        ClientProfile.objects.filter(lawyer=lawyer).update(lawyer=None)

    create_workspace_activity_log_entry(
        "lawyer_regional_enabled" if next_is_regional else "lawyer_regional_disabled",
        (
            f"Granted regional lawyer rights to '{lawyer.full_name}'"
            if next_is_regional
            else f"Removed regional lawyer rights from '{lawyer.full_name}'"
        ),
        (
            f"Lawyer {lawyer.full_name} can now manage regions and team members."
            if next_is_regional
            else f"Lawyer {lawyer.full_name} was switched to regular mode."
        ),
        target_lawyer_id=lawyer.id,
        related_lawyer_ids=[lawyer.id],
    )

    patch_keys = ["lawyers", "activityLog"]
    if not next_is_regional:
        patch_keys.append("clientProfileDirectory")

    return build_workspace_mutation_patch(
        *patch_keys,
        isLawyersBoardOrderDirty=True,
    )


@transaction.atomic
def toggle_lawyer_region_from_payload(payload):
    lawyer = Lawyer.objects.get(pk=payload["lawyerId"])
    if not lawyer.is_regional:
        return {}

    region = Region.objects.get(pk=payload["regionIdent"])
    has_region = lawyer.regions.filter(pk=region.pk).exists()
    if has_region:
        lawyer.regions.remove(region)
    else:
        lawyer.regions.add(region)

    create_workspace_activity_log_entry(
        "lawyer_region_removed" if has_region else "lawyer_region_added",
        (
            f"Removed region '{region.name}'"
            if has_region
            else f"Added region '{region.name}'"
        ),
        (
            f"Removed region {region.name} from {lawyer.full_name}'s responsibility."
            if has_region
            else f"Added region {region.name} to {lawyer.full_name}'s responsibility."
        ),
        target_lawyer_id=lawyer.id,
        related_lawyer_ids=[lawyer.id],
    )

    return build_workspace_mutation_patch("lawyers", "activityLog")


@transaction.atomic
def assign_subordinate_lawyer_from_payload(payload):
    manager = Lawyer.objects.get(pk=payload["managerLawyerId"])
    subordinate = Lawyer.objects.get(pk=payload["subordinateLawyerId"])

    if manager.pk == subordinate.pk:
        return {}

    for other_manager in Lawyer.objects.filter(subordinates=subordinate).exclude(pk=manager.pk):
        other_manager.subordinates.remove(subordinate)
    manager.subordinates.add(subordinate)

    create_workspace_activity_log_entry(
        "subordinate_added",
        f"Added '{subordinate.full_name}' to '{manager.full_name}'",
        f"{manager.full_name} now supervises lawyer {subordinate.full_name}.",
        target_lawyer_id=manager.id,
        related_lawyer_ids=[manager.id],
    )
    create_workspace_activity_log_entry(
        "manager_assigned",
        f"Assigned '{manager.full_name}' as manager",
        f"{subordinate.full_name} now works in {manager.full_name}'s team.",
        target_lawyer_id=subordinate.id,
        related_lawyer_ids=[subordinate.id],
    )

    return build_workspace_mutation_patch("lawyers", "activityLog")


@transaction.atomic
def remove_subordinate_lawyer_from_payload(payload):
    manager = Lawyer.objects.get(pk=payload["managerLawyerId"])
    subordinate = Lawyer.objects.get(pk=payload["subordinateLawyerId"])
    manager.subordinates.remove(subordinate)

    create_workspace_activity_log_entry(
        "subordinate_removed",
        f"Removed '{subordinate.full_name}' from '{manager.full_name}'",
        f"{manager.full_name} no longer supervises lawyer {subordinate.full_name}.",
        target_lawyer_id=manager.id,
        related_lawyer_ids=[manager.id],
    )
    create_workspace_activity_log_entry(
        "manager_removed",
        f"Removed '{manager.full_name}' as manager",
        f"{subordinate.full_name} is no longer assigned to {manager.full_name}.",
        target_lawyer_id=subordinate.id,
        related_lawyer_ids=[subordinate.id],
    )

    return build_workspace_mutation_patch("lawyers", "activityLog")

