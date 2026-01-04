from django.conf import settings
from django.db import models


class UserRoleProfile(models.Model):
    ROLE_CHIEF = "chief"
    ROLE_REGIONAL_LAWYER = "regional_lawyer"
    ROLE_LAWYER = "lawyer"

    ROLE_CHOICES = [
        (ROLE_CHIEF, "Chief"),
        (ROLE_REGIONAL_LAWYER, "Regional lawyer"),
        (ROLE_LAWYER, "Lawyer"),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="iku_profile",
    )
    role = models.CharField(max_length=32, choices=ROLE_CHOICES)
    lawyer = models.OneToOneField(
        "workspace_api.Lawyer",
        on_delete=models.SET_NULL,
        related_name="user_role_profile",
        null=True,
        blank=True,
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["user__email", "user__username"]

    def __str__(self):
        return f"{self.user.get_username()} ({self.role})"
