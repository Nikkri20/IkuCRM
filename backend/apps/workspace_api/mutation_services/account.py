from django.db import transaction

from .common import build_workspace_mutation_patch, get_workspace_account


@transaction.atomic
def update_account_from_payload(payload):
    account = get_workspace_account()
    account.avatar_url = str(payload.get("avatarUrl") or "").strip()
    account.save(update_fields=["avatar_url"])
    return build_workspace_mutation_patch("account")

