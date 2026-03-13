from django.db import transaction

from ..models import RegionCourt
from .common import build_workspace_mutation_patch, next_court_id, resolve_region


@transaction.atomic
def discard_pending_new_courts_from_payload(_payload):
    RegionCourt.objects.filter(is_pending_create=True).delete()
    return build_workspace_mutation_patch("regionCourtDirectory")


@transaction.atomic
def remove_pending_court_from_payload(payload):
    removed_count, _ = RegionCourt.objects.filter(
        pk=payload["courtId"],
        is_pending_create=True,
    ).delete()
    return build_workspace_mutation_patch(
        "regionCourtDirectory",
        removedPendingCourt=bool(removed_count),
    )


@transaction.atomic
def save_region_court_from_payload(payload):
    court = RegionCourt.objects.get(
        pk=payload["courtId"],
        region_id=payload["regionIdent"],
    )
    court.name = str(payload.get("name") or "").strip() or court.name
    court.address = str(payload.get("address") or "").strip()
    court.note = str(payload.get("note") or "").strip()
    court.is_pending_create = False
    court.save(update_fields=["name", "address", "note", "is_pending_create"])
    return build_workspace_mutation_patch("regionCourtDirectory")


@transaction.atomic
def delete_region_court_from_payload(payload):
    RegionCourt.objects.filter(
        region_id=payload["regionIdent"],
        pk=payload["courtId"],
    ).delete()
    return build_workspace_mutation_patch("regionCourtDirectory")


@transaction.atomic
def add_region_court_from_payload(payload):
    region_ident = str(payload.get("regionIdent") or "").strip()
    region_name = (
        str(payload.get("regionName") or "").strip()
        or str(payload.get("newRegionLabel") or "").strip()
        or region_ident
    )
    region = resolve_region(region_ident, region_name)
    court_id = str(payload.get("courtId") or "").strip() or next_court_id(region_ident)

    RegionCourt.objects.create(
        id=court_id,
        region=region,
        name=str(payload.get("newCourtLabel") or "").strip(),
        address="",
        note="",
        tone="",
        source_url="",
        is_pending_create=True,
    )

    return build_workspace_mutation_patch(
        "regionCourtDirectory",
        createdCourtId=court_id,
    )

