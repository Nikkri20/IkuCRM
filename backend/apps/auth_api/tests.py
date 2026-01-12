from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import UserRoleProfile


class AuthApiTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        User = get_user_model()
        user = User.objects.create_user(
            username="demo@ikucrm.local",
            email="demo@ikucrm.local",
            password="demo123",
            first_name="Aleksandr",
        )
        UserRoleProfile.objects.create(
            user=user,
            role=UserRoleProfile.ROLE_CHIEF,
        )

    def test_openapi_schema_is_available(self):
        response = self.client.get(reverse("schema"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("openapi", response.data)
        self.assertIn("paths", response.data)

    def test_openapi_schema_documents_scalable_workspace_reads(self):
        response = self.client.get(reverse("schema"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        paths = response.data["paths"]
        expected_paths = {
            "/api/workspace/bootstrap/shell",
            "/api/workspace/clients/list",
            "/api/workspace/clients/profiles/list",
            "/api/workspace/clients/documents/list",
            "/api/workspace/lawyers/list",
            "/api/workspace/tasks/range",
            "/api/workspace/activity/list",
            "/api/workspace/courts/list",
            "/api/workspace/regions/documents/list",
        }
        self.assertTrue(expected_paths.issubset(paths.keys()))

        task_parameters = {
            parameter["name"]
            for parameter in paths["/api/workspace/tasks/range"]["get"]["parameters"]
        }
        self.assertEqual(
            task_parameters,
            {"dateFrom", "dateTo", "limit", "offset"},
        )
        activity_tags = paths["/api/workspace/activity/list"]["get"]["tags"]
        self.assertEqual(activity_tags, ["workspace-activity"])

    def test_swagger_ui_is_available(self):
        response = self.client.get(reverse("swagger-ui"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertContains(response, 'id="swagger-ui"', status_code=status.HTTP_200_OK)

    def test_redoc_is_available(self):
        response = self.client.get(reverse("redoc"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertContains(response, "<redoc", status_code=status.HTTP_200_OK)

    def test_auth_bootstrap_returns_demo_credentials(self):
        response = self.client.get(reverse("auth-bootstrap"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("demoEmail", response.data)
        self.assertIn("demoPassword", response.data)
        self.assertEqual(response.data["codeLength"], 6)

    def test_request_login_code_returns_ok(self):
        response = self.client.post(
            reverse("auth-request-code"),
            {
                "email": "demo@ikucrm.local",
                "password": "demo123",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, {"ok": True})

    def test_request_login_code_rejects_wrong_password(self):
        response = self.client.post(
            reverse("auth-request-code"),
            {
                "email": "demo@ikucrm.local",
                "password": "wrong-password",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("detail", response.data)

    def test_verify_login_code_returns_ok_after_request(self):
        self.client.post(
            reverse("auth-request-code"),
            {
                "email": "demo@ikucrm.local",
                "password": "demo123",
            },
            format="json",
        )

        response = self.client.post(
            reverse("auth-verify-code"),
            {
                "email": "demo@ikucrm.local",
                "code": "123456",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, {"ok": True})
        self.assertIn("_auth_user_id", self.client.session)

    def test_verify_login_code_rejects_mismatched_email(self):
        self.client.post(
            reverse("auth-request-code"),
            {
                "email": "demo@ikucrm.local",
                "password": "demo123",
            },
            format="json",
        )

        response = self.client.post(
            reverse("auth-verify-code"),
            {
                "email": "other@ikucrm.local",
                "code": "123456",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("detail", response.data)
