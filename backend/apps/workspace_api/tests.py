import shutil
import re
from pathlib import Path

from django.contrib.auth import get_user_model
from django.core import mail
from django.db import connection
from django.core.management import call_command
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from apps.auth_api.models import UserRoleProfile
from apps.workspace_api.models import (
    ActivityLogEntry,
    Client,
    ClientDocument,
    ClientProfile,
    ClientTask,
    Lawyer,
    RegionCourt,
    RegionDocument,
    WorkspaceAccount,
)


TEST_MEDIA_ROOT = Path(__file__).resolve().parents[3] / "test-media"


@override_settings(MEDIA_ROOT=TEST_MEDIA_ROOT)
class WorkspaceApiTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo_workspace", reset=True, verbosity=0)

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(TEST_MEDIA_ROOT, ignore_errors=True)
        super().tearDownClass()

    def setUp(self):
        User = get_user_model()
        self.client.force_login(User.objects.get(email="demo@ikucrm.local"))

    def _login_as_lawyer_role(self, lawyer_id, role, email):
        User = get_user_model()
        user = User.objects.create_user(
            username=email,
            email=email,
            password="test-password",
        )
        UserRoleProfile.objects.create(
            user=user,
            role=role,
            lawyer=Lawyer.objects.get(pk=lawyer_id),
        )
        self.client.force_login(user)
        return user

    def _client_ids_for_lawyer(self, lawyer_id):
        return set(
            ClientProfile.objects.filter(lawyer_id=lawyer_id).values_list(
                "client_id",
                flat=True,
            )
        )

    def _region_idents_for_regular_lawyer(self, lawyer_id):
        own_client_regions = set(
            Client.objects.filter(profile__lawyer_id=lawyer_id).values_list(
                "region_id",
                flat=True,
            )
        )
        manager_regions = set(
            Lawyer.objects.filter(subordinates__id=lawyer_id).values_list(
                "regions__ident",
                flat=True,
            )
        )
        return {region_ident for region_ident in own_client_regions | manager_regions if region_ident}

    def _activity_ids_for_scope(self, client_ids, lawyer_ids):
        expected_ids = set()
        for entry in ActivityLogEntry.objects.all():
            related_lawyer_ids = set(entry.related_lawyer_ids or [])
            if (
                entry.target_client_id in client_ids
                or entry.target_lawyer_id in lawyer_ids
                or related_lawyer_ids.intersection(lawyer_ids)
            ):
                expected_ids.add(entry.id)
        return expected_ids

    def test_workspace_bootstrap_requires_authenticated_session(self):
        self.client.logout()

        response = self.client.get(reverse("workspace-bootstrap"))

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertIn("detail", response.data)

    def test_workspace_scalable_reads_require_authenticated_session(self):
        self.client.logout()

        endpoint_names = [
            "workspace-bootstrap-shell",
            "workspace-clients-list",
            "workspace-client-profiles-list",
            "workspace-client-documents-list",
            "workspace-lawyers-list",
            "workspace-tasks-range",
            "workspace-activity-list",
            "workspace-region-courts-list",
            "workspace-region-documents-list",
        ]

        for endpoint_name in endpoint_names:
            with self.subTest(endpoint_name=endpoint_name):
                response = self.client.get(reverse(endpoint_name))
                self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_workspace_bootstrap_returns_clients_and_lawyers(self):
        response = self.client.get(reverse("workspace-bootstrap"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("account", response.data)
        self.assertIn("workspace", response.data)
        self.assertIn("clients", response.data)
        self.assertIn("lawyers", response.data)
        self.assertIn("clientStatuses", response.data)
        self.assertIn("tasks", response.data)
        self.assertIn("activityLog", response.data)
        self.assertIn("capabilities", response.data)
        self.assertTrue(response.data["capabilities"]["canManageLawyers"])
        self.assertGreaterEqual(len(response.data["clients"]), 1)
        self.assertGreaterEqual(len(response.data["lawyers"]), 1)
        self.assertGreaterEqual(len(response.data["tasks"]), 1)
        self.assertGreaterEqual(len(response.data["activityLog"]), 1)

    def test_workspace_shell_bootstrap_is_small(self):
        response = self.client.get(reverse("workspace-bootstrap-shell"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("account", response.data)
        self.assertIn("capabilities", response.data)
        self.assertIn("workspace", response.data)
        self.assertIn("clientStatuses", response.data)
        self.assertNotIn("clients", response.data)
        self.assertNotIn("tasks", response.data)
        self.assertNotIn("activityLog", response.data)

    def test_workspace_clients_list_supports_pagination(self):
        response = self.client.get(
            reverse("workspace-clients-list"),
            {"limit": 1, "offset": 1},
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["limit"], 1)
        self.assertEqual(response.data["offset"], 1)
        self.assertGreaterEqual(response.data["total"], 3)
        self.assertEqual(len(response.data["items"]), 1)

    def test_workspace_lists_respect_regular_lawyer_visibility(self):
        self._login_as_lawyer_role(
            "lawyer-002",
            UserRoleProfile.ROLE_LAWYER,
            "maria.petrova@example.com",
        )

        clients_response = self.client.get(reverse("workspace-clients-list"))
        profiles_response = self.client.get(reverse("workspace-client-profiles-list"))
        documents_response = self.client.get(reverse("workspace-client-documents-list"))
        lawyers_response = self.client.get(reverse("workspace-lawyers-list"))
        tasks_response = self.client.get(reverse("workspace-tasks-range"))
        activity_response = self.client.get(reverse("workspace-activity-list"))
        courts_response = self.client.get(
            reverse("workspace-region-courts-list"),
            {"regionIdents": "66,74"},
        )
        region_documents_response = self.client.get(
            reverse("workspace-region-documents-list"),
            {"regionIdents": "66,74"},
        )

        self.assertEqual(clients_response.status_code, status.HTTP_200_OK)
        self.assertEqual(profiles_response.status_code, status.HTTP_200_OK)
        self.assertEqual(documents_response.status_code, status.HTTP_200_OK)
        self.assertEqual(lawyers_response.status_code, status.HTTP_200_OK)
        self.assertEqual(tasks_response.status_code, status.HTTP_200_OK)
        self.assertEqual(activity_response.status_code, status.HTTP_200_OK)
        self.assertEqual(courts_response.status_code, status.HTTP_200_OK)
        self.assertEqual(region_documents_response.status_code, status.HTTP_200_OK)
        expected_client_ids = self._client_ids_for_lawyer("lawyer-002")
        expected_activity_ids = self._activity_ids_for_scope(
            expected_client_ids,
            {"lawyer-002"},
        )
        expected_requested_region_idents = self._region_idents_for_regular_lawyer(
            "lawyer-002",
        ).intersection({"66", "74"})
        self.assertEqual(
            {client["id"] for client in clients_response.data["items"]},
            expected_client_ids,
        )
        self.assertEqual(
            {lawyer["id"] for lawyer in lawyers_response.data["items"]},
            {"lawyer-002"},
        )
        self.assertEqual(
            {task["clientId"] for task in tasks_response.data["items"]},
            expected_client_ids,
        )
        self.assertEqual(
            {entry["id"] for entry in activity_response.data["items"]},
            expected_activity_ids,
        )
        self.assertEqual(
            set(profiles_response.data["clientProfileDirectory"].keys()),
            expected_client_ids,
        )
        self.assertEqual(
            set(documents_response.data["clientDocumentDirectory"].keys()),
            expected_client_ids,
        )
        self.assertEqual(
            set(courts_response.data["regionCourtDirectory"].keys()),
            expected_requested_region_idents,
        )
        self.assertEqual(
            set(region_documents_response.data["regionDocumentDirectory"].keys()),
            expected_requested_region_idents,
        )

    def test_regional_lawyer_scalable_reads_match_bootstrap_visibility(self):
        self._login_as_lawyer_role(
            "lawyer-001",
            UserRoleProfile.ROLE_REGIONAL_LAWYER,
            "ivan.ivanov@example.com",
        )

        bootstrap_response = self.client.get(reverse("workspace-bootstrap"))
        clients_response = self.client.get(reverse("workspace-clients-list"))
        lawyers_response = self.client.get(reverse("workspace-lawyers-list"))
        tasks_response = self.client.get(reverse("workspace-tasks-range"))
        activity_response = self.client.get(reverse("workspace-activity-list"))
        courts_response = self.client.get(reverse("workspace-region-courts-list"))

        self.assertEqual(bootstrap_response.status_code, status.HTTP_200_OK)
        self.assertEqual(clients_response.status_code, status.HTTP_200_OK)
        self.assertEqual(lawyers_response.status_code, status.HTTP_200_OK)
        self.assertEqual(tasks_response.status_code, status.HTTP_200_OK)
        self.assertEqual(activity_response.status_code, status.HTTP_200_OK)
        self.assertEqual(courts_response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            {client["id"] for client in clients_response.data["items"]},
            {client["id"] for client in bootstrap_response.data["clients"]},
        )
        self.assertEqual(
            {lawyer["id"] for lawyer in lawyers_response.data["items"]},
            {lawyer["id"] for lawyer in bootstrap_response.data["lawyers"]},
        )
        self.assertEqual(
            {task["id"] for task in tasks_response.data["items"]},
            {task["id"] for task in bootstrap_response.data["tasks"]},
        )
        self.assertEqual(
            {entry["id"] for entry in activity_response.data["items"]},
            {entry["id"] for entry in bootstrap_response.data["activityLog"]},
        )
        self.assertEqual(
            set(courts_response.data["regionCourtDirectory"].keys()),
            set(bootstrap_response.data["regionCourtDirectory"].keys()),
        )

    def test_workspace_tasks_range_filters_by_due_date(self):
        response = self.client.get(
            reverse("workspace-tasks-range"),
            {"dateFrom": "2026-04-01", "dateTo": "2026-04-30"},
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["dateFrom"], "2026-04-01")
        self.assertEqual(response.data["dateTo"], "2026-04-30")
        self.assertTrue(response.data["items"])
        self.assertTrue(
            all(
                "2026-04-01" <= task["dueDate"] <= "2026-04-30"
                for task in response.data["items"]
            )
        )

    def test_workspace_directory_and_activity_list_endpoints(self):
        courts_response = self.client.get(
            reverse("workspace-region-courts-list"),
            {"regionIdents": "66"},
        )
        region_documents_response = self.client.get(
            reverse("workspace-region-documents-list"),
            {"regionIdents": "66"},
        )
        activity_response = self.client.get(
            reverse("workspace-activity-list"),
            {"limit": 2, "offset": 0},
        )

        self.assertEqual(courts_response.status_code, status.HTTP_200_OK)
        self.assertEqual(region_documents_response.status_code, status.HTTP_200_OK)
        self.assertEqual(activity_response.status_code, status.HTTP_200_OK)
        self.assertEqual(set(courts_response.data["regionCourtDirectory"].keys()), {"66"})
        self.assertEqual(set(region_documents_response.data["regionDocumentDirectory"].keys()), {"66"})
        self.assertEqual(activity_response.data["limit"], 2)
        self.assertLessEqual(len(activity_response.data["items"]), 2)

    def test_regular_lawyer_workspace_is_limited_to_own_clients_and_logs(self):
        self._login_as_lawyer_role(
            "lawyer-002",
            UserRoleProfile.ROLE_LAWYER,
            "maria.petrova@example.com",
        )

        response = self.client.get(reverse("workspace-bootstrap"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(response.data["capabilities"]["canViewLawyersTab"])
        self.assertFalse(response.data["capabilities"]["canManageLawyers"])
        self.assertTrue(response.data["capabilities"]["canCompleteTasks"])
        expected_client_ids = self._client_ids_for_lawyer("lawyer-002")
        expected_activity_ids = self._activity_ids_for_scope(
            expected_client_ids,
            {"lawyer-002"},
        )
        expected_region_idents = self._region_idents_for_regular_lawyer("lawyer-002")
        self.assertEqual(
            {client["id"] for client in response.data["clients"]},
            expected_client_ids,
        )
        self.assertEqual(
            set(response.data["clientProfileDirectory"].keys()),
            expected_client_ids,
        )
        self.assertEqual(
            {task["clientId"] for task in response.data["tasks"]},
            expected_client_ids,
        )
        self.assertEqual(
            set(response.data["regionCourtDirectory"].keys()),
            expected_region_idents,
        )
        self.assertEqual(
            {entry["id"] for entry in response.data["activityLog"]},
            expected_activity_ids,
        )

    def test_regional_lawyer_workspace_includes_team_logs(self):
        self._login_as_lawyer_role(
            "lawyer-001",
            UserRoleProfile.ROLE_REGIONAL_LAWYER,
            "ivan.ivanov@example.com",
        )

        response = self.client.get(reverse("workspace-bootstrap"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data["capabilities"]["canViewLawyersTab"])
        self.assertFalse(response.data["capabilities"]["canManageLawyers"])
        self.assertEqual(
            {lawyer["id"] for lawyer in response.data["lawyers"]},
            {"lawyer-001", "lawyer-002"},
        )
        expected_client_ids = set(
            Client.objects.filter(region_id="66").values_list("id", flat=True)
        ) | self._client_ids_for_lawyer("lawyer-002")
        expected_activity_ids = self._activity_ids_for_scope(
            expected_client_ids,
            {"lawyer-001", "lawyer-002"},
        )
        self.assertEqual(
            {entry["id"] for entry in response.data["activityLog"]},
            expected_activity_ids,
        )

    def test_regular_lawyer_cannot_mutate_clients_or_tasks(self):
        self._login_as_lawyer_role(
            "lawyer-002",
            UserRoleProfile.ROLE_LAWYER,
            "maria.petrova@example.com",
        )

        delete_response = self.client.post(
            reverse("workspace-client-delete"),
            {"clientId": "client-001"},
            format="json",
        )
        task_response = self.client.post(
            reverse("workspace-task-update"),
            {
                "taskId": "task-001",
                "clientId": "client-001",
                "draft": {
                    "title": "Changed by regular lawyer",
                    "description": "Should be forbidden.",
                    "dueDate": "2026-05-10",
                    "attachments": [],
                },
            },
            format="json",
        )

        self.assertEqual(delete_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(task_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(Client.objects.filter(pk="client-001").exists())
        self.assertNotEqual(ClientTask.objects.get(pk="task-001").title, "Changed by regular lawyer")

    def test_regular_lawyer_can_complete_own_task_only(self):
        self._login_as_lawyer_role(
            "lawyer-002",
            UserRoleProfile.ROLE_LAWYER,
            "maria.petrova@example.com",
        )

        own_task_response = self.client.post(
            reverse("workspace-task-complete"),
            {"taskId": "task-001"},
            format="json",
        )
        other_task_response = self.client.post(
            reverse("workspace-task-complete"),
            {"taskId": "task-002"},
            format="json",
        )

        self.assertEqual(own_task_response.status_code, status.HTTP_200_OK)
        self.assertEqual(other_task_response.status_code, status.HTTP_403_FORBIDDEN)

        own_task = ClientTask.objects.get(pk="task-001")
        other_task = ClientTask.objects.get(pk="task-002")
        self.assertTrue(own_task.is_completed)
        self.assertIsNotNone(own_task.completed_at)
        self.assertFalse(other_task.is_completed)
        completed_entry = ActivityLogEntry.objects.get(kind="task_completed")
        self.assertEqual(completed_entry.actor_name, "Петрова Мария Дмитриевна")
        self.assertEqual(completed_entry.actor_role, "Lawyer")
        completed_task = next(item for item in own_task_response.data["tasks"] if item["id"] == "task-001")
        self.assertTrue(completed_task["isCompleted"])
        self.assertTrue(completed_task["completedAt"])

    def test_chief_can_issue_lawyer_account_and_lawyer_can_login(self):
        response = self.client.post(
            reverse("workspace-lawyer-account-issue"),
            {
                "lawyerId": "lawyer-002",
                "role": UserRoleProfile.ROLE_LAWYER,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        issued_account = response.data["issuedAccount"]
        expected_email = Lawyer.objects.get(pk="lawyer-002").email
        self.assertEqual(issued_account["lawyerId"], "lawyer-002")
        self.assertEqual(issued_account["email"], expected_email)
        self.assertEqual(issued_account["role"], UserRoleProfile.ROLE_LAWYER)
        self.assertNotIn("temporaryPassword", issued_account)
        self.assertTrue(issued_account["delivery"]["sent"])
        self.assertEqual(issued_account["delivery"]["recipient"], expected_email)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, [expected_email])
        temporary_password_match = re.search(r"Temporary password: (\S+)", mail.outbox[0].body)
        self.assertIsNotNone(temporary_password_match)
        temporary_password = temporary_password_match.group(1)

        User = get_user_model()
        issued_user = User.objects.get(email=expected_email)
        issued_profile = UserRoleProfile.objects.get(user=issued_user)
        self.assertEqual(issued_profile.lawyer_id, "lawyer-002")
        self.assertEqual(issued_profile.role, UserRoleProfile.ROLE_LAWYER)
        self.assertTrue(
            ActivityLogEntry.objects.filter(
                kind="lawyer_account_issued",
                target_lawyer_id="lawyer-002",
            ).exists()
        )

        self.client.logout()
        request_code_response = self.client.post(
            reverse("auth-request-code"),
            {
                "email": issued_account["email"],
                "password": temporary_password,
            },
            format="json",
        )
        verify_response = self.client.post(
            reverse("auth-verify-code"),
            {
                "email": issued_account["email"],
                "code": "123456",
            },
            format="json",
        )

        self.assertEqual(request_code_response.status_code, status.HTTP_200_OK)
        self.assertEqual(verify_response.status_code, status.HTTP_200_OK)

    def test_regional_lawyer_cannot_issue_accounts(self):
        self._login_as_lawyer_role(
            "lawyer-001",
            UserRoleProfile.ROLE_REGIONAL_LAWYER,
            "ivan.ivanov@example.com",
        )

        response = self.client.post(
            reverse("workspace-lawyer-account-issue"),
            {"lawyerId": "lawyer-002"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(
            get_user_model().objects.filter(email="maria.petrova@example.com").exists()
        )

    def test_regional_lawyer_can_manage_team_tasks_but_not_lawyers_or_other_regions(self):
        self._login_as_lawyer_role(
            "lawyer-001",
            UserRoleProfile.ROLE_REGIONAL_LAWYER,
            "ivan.ivanov@example.com",
        )

        task_response = self.client.post(
            reverse("workspace-task-update"),
            {
                "taskId": "task-001",
                "clientId": "client-001",
                "draft": {
                    "title": "Regional update",
                    "description": "Allowed for team client.",
                    "dueDate": "2026-05-10",
                    "attachments": [],
                },
            },
            format="json",
        )
        create_lawyer_response = self.client.post(
            reverse("workspace-lawyer-create"),
            {
                "draft": {
                    "fullName": "Forbidden Lawyer",
                    "email": "forbidden@example.com",
                    "isRegional": False,
                    "regionIdents": [],
                },
                "avatarUrl": "",
            },
            format="json",
        )
        other_region_document_response = self.client.post(
            reverse("workspace-region-document-upload"),
            {
                "regionIdent": "72",
                "category": "Region file",
                "temporaryDocumentId": "forbidden-region-upload",
                "file": SimpleUploadedFile(
                    "forbidden.docx",
                    b"forbidden",
                    content_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                ),
            },
        )

        self.assertEqual(task_response.status_code, status.HTTP_200_OK)
        self.assertEqual(ClientTask.objects.get(pk="task-001").title, "Regional update")
        updated_entry = next(
            entry
            for entry in ActivityLogEntry.objects.filter(kind="task_updated")
            if entry.summary == "Updated task 'Regional update'"
        )
        self.assertEqual(updated_entry.actor_name, "Иванов Иван Сергеевич")
        self.assertEqual(updated_entry.actor_role, "Regional lawyer")
        self.assertEqual(create_lawyer_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(other_region_document_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(Lawyer.objects.filter(email="forbidden@example.com").exists())

    def test_update_account_persists_avatar_and_returns_patch(self):
        response = self.client.post(
            reverse("workspace-account-update"),
            {"avatarUrl": "data:image/png;base64,new-avatar"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        account = WorkspaceAccount.objects.get(pk="workspace-account-main")
        self.assertEqual(account.avatar_url, "data:image/png;base64,new-avatar")
        self.assertEqual(response.data["account"]["avatarUrl"], "data:image/png;base64,new-avatar")

    def test_create_client_persists_and_returns_patch(self):
        response = self.client.post(
            reverse("workspace-client-create"),
            {
                "draft": {
                    "fullName": "Test Client",
                    "phone": "+7 (999) 111-22-33",
                    "email": "test-client@example.com",
                    "city": "Yekaterinburg",
                    "telegram": "@testclient",
                    "vk": "",
                    "statusKey": "newDeal",
                    "lawyerId": "lawyer-001",
                    "regionIdent": "66",
                    "regionName": "Sverdlovsk region",
                },
                "avatarUrl": "data:image/png;base64,test",
                "documents": [
                    {
                        "id": "draft-doc-1",
                        "name": "Client note.pdf",
                        "category": "Local file",
                        "updatedAt": "2026-04-06",
                    }
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        created_client_id = response.data["createdClientId"]
        created_client = Client.objects.get(pk=created_client_id)
        created_profile = ClientProfile.objects.get(client=created_client)

        self.assertEqual(created_client.full_name, "Test Client")
        self.assertEqual(created_client.region_id, "66")
        self.assertEqual(created_profile.lawyer_id, "lawyer-001")
        self.assertEqual(created_profile.telegram, "@testclient")
        self.assertEqual(ClientDocument.objects.filter(client=created_client).count(), 1)
        self.assertIn("clients", response.data)
        self.assertIn(created_client_id, response.data["clientProfileDirectory"])

    def test_update_client_profile_persists_changes(self):
        response = self.client.post(
            reverse("workspace-client-update"),
            {
                "clientId": "client-001",
                "draft": {
                    "fullName": "Updated Mikhail Sedov",
                    "phone": "+7 (343) 000-00-00",
                    "email": "updated@example.com",
                    "city": "Perm",
                    "telegram": "@updated",
                    "vk": "vk.com/updated",
                    "statusKey": "completed",
                },
                "avatarUrl": "data:image/png;base64,updated",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        updated_client = Client.objects.get(pk="client-001")
        updated_profile = ClientProfile.objects.get(client_id="client-001")

        self.assertEqual(updated_client.full_name, "Updated Mikhail Sedov")
        self.assertEqual(updated_client.status_key, "completed")
        self.assertEqual(updated_profile.telegram, "@updated")
        self.assertEqual(updated_profile.avatar_url, "data:image/png;base64,updated")

    def test_delete_client_removes_records_and_returns_patch(self):
        response = self.client.post(
            reverse("workspace-client-delete"),
            {
                "clientId": "client-002",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(Client.objects.filter(pk="client-002").exists())
        self.assertNotIn("client-002", response.data["clientProfileDirectory"])
        self.assertNotIn("client-002", response.data["clientDocumentDirectory"])

    def test_update_client_lawyer_reassigns_profile(self):
        response = self.client.post(
            reverse("workspace-client-lawyer-update"),
            {
                "clientId": "client-001",
                "lawyerId": "lawyer-001",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        profile = ClientProfile.objects.get(client_id="client-001")
        self.assertEqual(profile.lawyer_id, "lawyer-001")
        self.assertEqual(response.data["clientProfileDirectory"]["client-001"]["lawyerId"], "lawyer-001")

    def test_remove_client_document_updates_directory(self):
        response = self.client.post(
            reverse("workspace-client-document-delete"),
            {"clientId": "client-001", "documentId": "client-doc-001-1"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(ClientDocument.objects.filter(pk="client-doc-001-1").exists())
        self.assertEqual(response.data["clientDocumentDirectory"]["client-001"]["documents"], [])
        deleted_log = ActivityLogEntry.objects.get(
            kind="client_document_deleted",
            target_client_id="client-001",
        )
        self.assertEqual(deleted_log.actor_role, "Chief")
        self.assertIn("Deleted document", deleted_log.summary)
        self.assertIn("activityLog", response.data)

    def test_upload_client_document_persists_file_and_returns_directory_entry(self):
        response = self.client.post(
            reverse("workspace-client-document-upload"),
            {
                "clientId": "client-001",
                "category": "Client file",
                "temporaryDocumentId": "client-upload-client-001-temp",
                "file": SimpleUploadedFile(
                    "passport-copy.pdf",
                    b"fake-pdf-client-content",
                    content_type="application/pdf",
                ),
            },
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        uploaded_document = ClientDocument.objects.exclude(file="").get(client_id="client-001")
        self.assertEqual(uploaded_document.name, "passport-copy.pdf")
        self.assertTrue(uploaded_document.file.name)

        response_documents = response.data["clientDocumentDirectory"]["client-001"]["documents"]
        matching_document = next(item for item in response_documents if item["id"] == uploaded_document.id)
        self.assertEqual(
            matching_document["sourceUrl"],
            f"/api/workspace/clients/documents/{uploaded_document.id}/download",
        )
        self.assertTrue(matching_document["sizeLabel"])

        download_response = self.client.get(
            reverse(
                "workspace-client-document-download",
                kwargs={"document_id": uploaded_document.id},
            )
        )
        self.assertEqual(download_response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            b"".join(download_response.streaming_content),
            b"fake-pdf-client-content",
        )
        uploaded_log = ActivityLogEntry.objects.get(
            kind="client_document_uploaded",
            target_client_id="client-001",
        )
        downloaded_log = ActivityLogEntry.objects.get(
            kind="client_document_downloaded",
            target_client_id="client-001",
        )
        self.assertEqual(uploaded_log.actor_role, "Chief")
        self.assertEqual(downloaded_log.actor_role, "Chief")
        self.assertIn("passport-copy.pdf", uploaded_log.summary)
        self.assertIn("passport-copy.pdf", downloaded_log.summary)

    def test_regular_lawyer_cannot_download_other_client_document(self):
        self._login_as_lawyer_role(
            "lawyer-002",
            UserRoleProfile.ROLE_LAWYER,
            "maria.petrova@example.com",
        )
        document = ClientDocument.objects.create(
            id="client-doc-private-other",
            client_id="client-002",
            name="private-other.pdf",
            category="Client file",
            updated_at="2026-04-23",
            file=SimpleUploadedFile(
                "private-other.pdf",
                b"private-other",
                content_type="application/pdf",
            ),
        )

        response = self.client.get(
            reverse(
                "workspace-client-document-download",
                kwargs={"document_id": document.id},
            )
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(
            ActivityLogEntry.objects.filter(
                kind="client_document_downloaded",
                target_client_id="client-002",
            ).exists()
        )

    def test_upload_rejects_unsupported_client_document_type(self):
        response = self.client.post(
            reverse("workspace-client-document-upload"),
            {
                "clientId": "client-001",
                "category": "Client file",
                "temporaryDocumentId": "client-upload-invalid-temp",
                "file": SimpleUploadedFile(
                    "malware.exe",
                    b"fake-exe-content",
                    content_type="application/octet-stream",
                ),
            },
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("file", response.data)

    def test_remove_region_document_updates_directory(self):
        response = self.client.post(
            reverse("workspace-region-document-delete"),
            {"regionIdent": "66", "documentId": "region-doc-66-1"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(RegionDocument.objects.filter(pk="region-doc-66-1").exists())
        remaining_document_ids = {
            document["id"]
            for document in response.data["regionDocumentDirectory"].get("66", {}).get("documents", [])
        }
        self.assertNotIn("region-doc-66-1", remaining_document_ids)
        deleted_log = ActivityLogEntry.objects.get(kind="region_document_deleted")
        self.assertEqual(deleted_log.actor_role, "Chief")
        self.assertIn("Deleted region document", deleted_log.summary)
        self.assertIn("lawyer-001", deleted_log.related_lawyer_ids)

    def test_upload_region_document_persists_file_and_returns_directory_entry(self):
        response = self.client.post(
            reverse("workspace-region-document-upload"),
            {
                "regionIdent": "66",
                "category": "Region file",
                "temporaryDocumentId": "region-upload-66-temp",
                "file": SimpleUploadedFile(
                    "court-reference.docx",
                    b"fake-docx-region-content",
                    content_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                ),
            },
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        uploaded_document = RegionDocument.objects.exclude(file="").get(region_id="66")
        self.assertEqual(uploaded_document.name, "court-reference.docx")
        self.assertTrue(uploaded_document.file.name)

        response_documents = response.data["regionDocumentDirectory"]["66"]["documents"]
        matching_document = next(item for item in response_documents if item["id"] == uploaded_document.id)
        self.assertEqual(
            matching_document["sourceUrl"],
            f"/api/workspace/regions/documents/{uploaded_document.id}/download",
        )
        self.assertTrue(matching_document["sizeLabel"])

        download_response = self.client.get(
            reverse(
                "workspace-region-document-download",
                kwargs={"document_id": uploaded_document.id},
            )
        )
        self.assertEqual(download_response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            b"".join(download_response.streaming_content),
            b"fake-docx-region-content",
        )
        uploaded_log = ActivityLogEntry.objects.get(kind="region_document_uploaded")
        downloaded_log = ActivityLogEntry.objects.get(kind="region_document_downloaded")
        self.assertEqual(uploaded_log.actor_role, "Chief")
        self.assertEqual(downloaded_log.actor_role, "Chief")
        self.assertIn("court-reference.docx", uploaded_log.summary)
        self.assertIn("court-reference.docx", downloaded_log.summary)
        self.assertIn("lawyer-001", uploaded_log.related_lawyer_ids)

    def test_add_save_and_remove_pending_court_flow(self):
        create_response = self.client.post(
            reverse("workspace-court-create"),
            {
                "regionIdent": "66",
                "regionName": "Sverdlovsk region",
                "newCourtLabel": "New court",
                "newRegionLabel": "New region",
            },
            format="json",
        )

        self.assertEqual(create_response.status_code, status.HTTP_200_OK)
        created_court_id = create_response.data["createdCourtId"]
        created_court = RegionCourt.objects.get(pk=created_court_id)
        self.assertTrue(created_court.is_pending_create)
        created_bucket = create_response.data["regionCourtDirectory"]["66"]["courts"]
        self.assertTrue(any(item["id"] == created_court_id and item["isPendingCreate"] for item in created_bucket))

        save_response = self.client.post(
            reverse("workspace-court-update"),
            {
                "regionIdent": "66",
                "courtId": created_court_id,
                "name": "Updated pending court",
                "address": "Yekaterinburg, Lenin, 10",
                "note": "Ready for use",
            },
            format="json",
        )

        self.assertEqual(save_response.status_code, status.HTTP_200_OK)
        created_court.refresh_from_db()
        self.assertFalse(created_court.is_pending_create)
        self.assertEqual(created_court.name, "Updated pending court")

        remove_pending_response = self.client.post(
            reverse("workspace-court-pending-delete"),
            {"courtId": created_court_id},
            format="json",
        )
        self.assertEqual(remove_pending_response.status_code, status.HTTP_200_OK)
        self.assertFalse(remove_pending_response.data["removedPendingCourt"])

        delete_response = self.client.post(
            reverse("workspace-court-delete"),
            {"regionIdent": "66", "courtId": created_court_id},
            format="json",
        )
        self.assertEqual(delete_response.status_code, status.HTTP_200_OK)
        self.assertFalse(RegionCourt.objects.filter(pk=created_court_id).exists())

    def test_discard_pending_courts_removes_all_pending_records(self):
        pending_court = RegionCourt.objects.create(
            id="court-pending-test",
            region_id="66",
            name="New court",
            address="",
            tone="",
            note="",
            source_url="",
            is_pending_create=True,
        )

        response = self.client.post(
            reverse("workspace-court-pending-discard"),
            {},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(RegionCourt.objects.filter(pk=pending_court.pk).exists())

    def test_create_delete_and_update_lawyer_flows(self):
        create_response = self.client.post(
            reverse("workspace-lawyer-create"),
            {
                "draft": {
                    "fullName": "Dmitry Kuznetsov",
                    "email": "dmitry.kuznetsov@example.com",
                    "isRegional": True,
                    "regionIdents": ["66", "72"],
                },
                "avatarUrl": "data:image/png;base64,lawyer",
            },
            format="json",
        )

        self.assertEqual(create_response.status_code, status.HTTP_200_OK)
        created_lawyer_id = create_response.data["createdLawyerId"]
        created_lawyer = Lawyer.objects.get(pk=created_lawyer_id)
        self.assertTrue(created_lawyer.is_regional)
        self.assertEqual(created_lawyer.regions.count(), 2)
        self.assertTrue(create_response.data["isLawyersBoardOrderDirty"])

        regional_status_response = self.client.post(
            reverse("workspace-lawyer-regional-status"),
            {"lawyerId": created_lawyer_id, "isRegional": False},
            format="json",
        )
        self.assertEqual(regional_status_response.status_code, status.HTTP_200_OK)
        created_lawyer.refresh_from_db()
        self.assertFalse(created_lawyer.is_regional)
        self.assertEqual(created_lawyer.regions.count(), 0)

        delete_response = self.client.post(
            reverse("workspace-lawyer-delete"),
            {"lawyerId": created_lawyer_id},
            format="json",
        )
        self.assertEqual(delete_response.status_code, status.HTTP_200_OK)
        self.assertFalse(Lawyer.objects.filter(pk=created_lawyer_id).exists())

    def test_toggle_region_and_subordinate_assignment_for_lawyer(self):
        toggle_region_response = self.client.post(
            reverse("workspace-lawyer-region-toggle"),
            {"lawyerId": "lawyer-001", "regionIdent": "72"},
            format="json",
        )
        self.assertEqual(toggle_region_response.status_code, status.HTTP_200_OK)
        self.assertTrue(Lawyer.objects.get(pk="lawyer-001").regions.filter(pk="72").exists())

        assign_response = self.client.post(
            reverse("workspace-lawyer-subordinate-assign"),
            {"managerLawyerId": "lawyer-001", "subordinateLawyerId": "lawyer-002"},
            format="json",
        )
        self.assertEqual(assign_response.status_code, status.HTTP_200_OK)
        self.assertTrue(Lawyer.objects.get(pk="lawyer-001").subordinates.filter(pk="lawyer-002").exists())

        remove_response = self.client.post(
            reverse("workspace-lawyer-subordinate-remove"),
            {"managerLawyerId": "lawyer-001", "subordinateLawyerId": "lawyer-002"},
            format="json",
        )
        self.assertEqual(remove_response.status_code, status.HTTP_200_OK)
        self.assertFalse(Lawyer.objects.get(pk="lawyer-001").subordinates.filter(pk="lawyer-002").exists())

    def test_create_client_task_persists_and_returns_patch(self):
        response = self.client.post(
            reverse("workspace-task-create"),
            {
                "clientId": "client-001",
                "draft": {
                    "title": "Prepare witness note",
                    "description": "Draft a witness summary before the hearing.",
                    "dueDate": "2026-04-30",
                    "attachments": [
                        {
                            "id": "attach-new-1",
                            "name": "witness-note-template.docx",
                            "category": "Template",
                            "updatedAt": "2026-04-23",
                        }
                    ],
                },
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        created_task_id = response.data["createdTaskId"]
        created_task = ClientTask.objects.get(pk=created_task_id)

        self.assertEqual(created_task.client_id, "client-001")
        self.assertEqual(created_task.title, "Prepare witness note")
        self.assertEqual(len(created_task.attachments), 1)
        self.assertTrue(any(task["id"] == created_task_id for task in response.data["tasks"]))
        self.assertGreaterEqual(len(response.data["activityLog"]), 1)
        created_entry = next(
            entry
            for entry in ActivityLogEntry.objects.filter(kind="task_created", target_client_id="client-001")
            if entry.summary == "Added task 'Prepare witness note'"
        )
        self.assertEqual(created_entry.actor_name, "Aleksandr")
        self.assertEqual(created_entry.actor_role, "Chief")

    def test_update_client_task_persists_changes(self):
        response = self.client.post(
            reverse("workspace-task-update"),
            {
                "taskId": "task-001",
                "clientId": "client-001",
                "draft": {
                    "title": "Collect signed passport copy",
                    "description": "Collect the signed and stamped passport copy.",
                    "dueDate": "2026-05-02",
                    "attachments": [],
                },
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        task = ClientTask.objects.get(pk="task-001")
        self.assertEqual(task.title, "Collect signed passport copy")
        self.assertEqual(str(task.due_date), "2026-05-02")
        self.assertEqual(task.attachments, [])
        self.assertTrue(any(item["id"] == "task-001" for item in response.data["tasks"]))

    def test_delete_client_task_removes_record(self):
        response = self.client.post(
            reverse("workspace-task-delete"),
            {
                "taskId": "task-002",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(ClientTask.objects.filter(pk="task-002").exists())
        self.assertFalse(any(item["id"] == "task-002" for item in response.data["tasks"]))
        self.assertTrue(ActivityLogEntry.objects.filter(kind="task_deleted").exists())

    def test_upload_client_document_rejects_oversized_file(self):
        oversized_content = b"x" * 101
        with self.settings(WORKSPACE_DOCUMENT_MAX_UPLOAD_SIZE=100):
            response = self.client.post(
                reverse("workspace-client-document-upload"),
                {
                    "clientId": "client-001",
                    "category": "Client file",
                    "temporaryDocumentId": "client-upload-oversized-temp",
                    "file": SimpleUploadedFile(
                        "huge-file.pdf",
                        oversized_content,
                        content_type="application/pdf",
                    ),
                },
            )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("file", response.data)
        self.assertFalse(ClientDocument.objects.filter(name="huge-file.pdf").exists())

    def test_clients_list_pagination_beyond_total_returns_empty_items(self):
        total_response = self.client.get(reverse("workspace-clients-list"))
        total = total_response.data["total"]

        response = self.client.get(
            reverse("workspace-clients-list"),
            {"limit": 10, "offset": total + 100},
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["items"], [])
        self.assertEqual(response.data["total"], total)

    def test_complete_already_completed_task_is_idempotent(self):
        self._login_as_lawyer_role(
            "lawyer-002",
            UserRoleProfile.ROLE_LAWYER,
            "maria.petrova@example.com",
        )

        self.client.post(
            reverse("workspace-task-complete"),
            {"taskId": "task-001"},
            format="json",
        )
        second_response = self.client.post(
            reverse("workspace-task-complete"),
            {"taskId": "task-001"},
            format="json",
        )

        self.assertEqual(second_response.status_code, status.HTTP_200_OK)
        completed_task = ClientTask.objects.get(pk="task-001")
        self.assertTrue(completed_task.is_completed)
        log_count = ActivityLogEntry.objects.filter(
            kind="task_completed",
            target_client_id="client-001",
        ).count()
        self.assertEqual(log_count, 1)

    def test_tasks_range_with_invalid_date_format_returns_400(self):
        response = self.client.get(
            reverse("workspace-tasks-range"),
            {"dateFrom": "not-a-date", "dateTo": "also-not-a-date"},
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_create_client_with_empty_name_returns_400(self):
        response = self.client.post(
            reverse("workspace-client-create"),
            {
                "draft": {
                    "fullName": "",
                    "phone": "",
                    "email": "",
                    "city": "",
                    "telegram": "",
                    "vk": "",
                    "statusKey": "newDeal",
                    "lawyerId": "",
                    "regionIdent": "",
                    "regionName": "",
                },
                "avatarUrl": "",
                "documents": [],
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_sensitive_fields_are_encrypted_at_rest(self):
        with connection.cursor() as cursor:
            cursor.execute(
                "SELECT full_name, phone, email, city FROM workspace_api_client WHERE id = %s",
                ["client-001"],
            )
            full_name, phone, email, city = cursor.fetchone()

            cursor.execute(
                "SELECT title, description FROM workspace_api_clienttask WHERE id = %s",
                ["task-001"],
            )
            task_title, task_description = cursor.fetchone()

        self.assertNotEqual(full_name, "Mikhail Sedov")
        self.assertNotEqual(phone, "+7 (343) 244-72-51")
        self.assertNotEqual(email, "sedov.mr@ikufake.ru")
        self.assertNotEqual(city, "Yekaterinburg")
        self.assertTrue(str(full_name).startswith("enc::"))
        self.assertTrue(str(task_title).startswith("enc::"))
        self.assertTrue(str(task_description).startswith("enc::"))
