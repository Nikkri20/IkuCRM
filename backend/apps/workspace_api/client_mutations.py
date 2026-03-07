"""Compatibility facade for workspace mutation services.

Views import from this module, while implementation lives in small domain files
under mutation_services.
"""

from .mutation_services.account import update_account_from_payload
from .mutation_services.activity import create_workspace_activity_log_entry
from .mutation_services.clients import (
    create_client_from_payload,
    delete_client_from_payload,
    update_client_lawyer_from_payload,
    update_client_profile_from_payload,
)
from .mutation_services.courts import (
    add_region_court_from_payload,
    delete_region_court_from_payload,
    discard_pending_new_courts_from_payload,
    remove_pending_court_from_payload,
    save_region_court_from_payload,
)
from .mutation_services.documents import (
    remove_client_document_from_payload,
    remove_region_document_from_payload,
    upload_client_document_from_payload,
    upload_region_document_from_payload,
)
from .mutation_services.lawyers import (
    assign_subordinate_lawyer_from_payload,
    create_lawyer_from_payload,
    delete_lawyer_from_payload,
    issue_lawyer_account_from_payload,
    remove_subordinate_lawyer_from_payload,
    toggle_lawyer_region_from_payload,
    update_lawyer_regional_status_from_payload,
)
from .mutation_services.runtime import (
    bind_workspace_mutation_user,
    reset_workspace_mutation_user,
)
from .mutation_services.tasks import (
    complete_client_task_from_payload,
    create_client_task_from_payload,
    delete_client_task_from_payload,
    update_client_task_from_payload,
)


__all__ = [
    "add_region_court_from_payload",
    "assign_subordinate_lawyer_from_payload",
    "bind_workspace_mutation_user",
    "complete_client_task_from_payload",
    "create_client_from_payload",
    "create_client_task_from_payload",
    "create_lawyer_from_payload",
    "create_workspace_activity_log_entry",
    "delete_client_from_payload",
    "delete_client_task_from_payload",
    "delete_lawyer_from_payload",
    "delete_region_court_from_payload",
    "discard_pending_new_courts_from_payload",
    "issue_lawyer_account_from_payload",
    "remove_client_document_from_payload",
    "remove_pending_court_from_payload",
    "remove_region_document_from_payload",
    "remove_subordinate_lawyer_from_payload",
    "reset_workspace_mutation_user",
    "save_region_court_from_payload",
    "toggle_lawyer_region_from_payload",
    "update_account_from_payload",
    "update_client_lawyer_from_payload",
    "update_client_profile_from_payload",
    "update_client_task_from_payload",
    "update_lawyer_regional_status_from_payload",
    "upload_client_document_from_payload",
    "upload_region_document_from_payload",
]

