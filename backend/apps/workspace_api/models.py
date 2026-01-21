from django.conf import settings
from django.db import models

from apps.common.fields import EncryptedTextField


def client_document_upload_to(instance, filename):
    return f"workspace/client-documents/{instance.client_id}/{filename}"


def region_document_upload_to(instance, filename):
    return f"workspace/region-documents/{instance.region_id}/{filename}"


class Region(models.Model):
    ident = models.CharField(max_length=32, primary_key=True)
    name = models.CharField(max_length=255)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class WorkspaceAccount(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="workspace_account",
        null=True,
        blank=True,
    )
    name = EncryptedTextField()
    role = EncryptedTextField()
    email = EncryptedTextField()
    avatar_url = models.TextField(blank=True)
    assigned_region = models.ForeignKey(
        Region,
        on_delete=models.SET_NULL,
        related_name="workspace_accounts",
        null=True,
        blank=True,
    )

    def __str__(self):
        return self.name


class Lawyer(models.Model):
    id = models.CharField(max_length=64, primary_key=True)
    full_name = EncryptedTextField()
    email = models.EmailField(unique=True)
    avatar_url = models.TextField(blank=True)
    is_regional = models.BooleanField(default=False)
    regions = models.ManyToManyField(Region, related_name="lawyers", blank=True)
    subordinates = models.ManyToManyField(
        "self",
        symmetrical=False,
        related_name="managers",
        blank=True,
    )

    class Meta:
        ordering = ["email", "id"]

    def __str__(self):
        return self.full_name


class Client(models.Model):
    STATUS_NEW_DEAL = "newDeal"
    STATUS_COLLECTING_DOCS = "collectingDocs"
    STATUS_PREPARING_FOR_AUTHORITIES = "preparingForAuthorities"
    STATUS_UNDER_REVIEW = "underReview"
    STATUS_PREPARING_FOR_COURT = "preparingForCourt"
    STATUS_IN_COURT = "inCourt"
    STATUS_TERMINATED = "terminated"
    STATUS_COMPLETED = "completed"

    STATUS_CHOICES = [
        (STATUS_NEW_DEAL, "New deal"),
        (STATUS_COLLECTING_DOCS, "Collecting documents"),
        (STATUS_PREPARING_FOR_AUTHORITIES, "Preparing documents for authorities"),
        (STATUS_UNDER_REVIEW, "Documents under review"),
        (STATUS_PREPARING_FOR_COURT, "Preparing documents for court"),
        (STATUS_IN_COURT, "Court process"),
        (STATUS_TERMINATED, "Contract terminated"),
        (STATUS_COMPLETED, "Got apartment"),
    ]

    id = models.CharField(max_length=64, primary_key=True)
    full_name = EncryptedTextField()
    phone = EncryptedTextField()
    email = EncryptedTextField()
    region = models.ForeignKey(
        Region,
        on_delete=models.SET_NULL,
        related_name="clients",
        null=True,
        blank=True,
    )
    city = EncryptedTextField()
    created_at = models.DateField()
    status_key = models.CharField(max_length=64, choices=STATUS_CHOICES, default=STATUS_NEW_DEAL)

    class Meta:
        ordering = ["-created_at", "id"]

    def __str__(self):
        return self.full_name


class ClientProfile(models.Model):
    client = models.OneToOneField(Client, on_delete=models.CASCADE, related_name="profile")
    avatar_url = models.TextField(blank=True)
    lawyer = models.ForeignKey(
        Lawyer,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_client_profiles",
    )
    telegram = EncryptedTextField(blank=True)
    vk = EncryptedTextField(blank=True)

    def __str__(self):
        return f"Profile: {self.client_id}"


class RegionCourt(models.Model):
    id = models.CharField(max_length=64, primary_key=True)
    region = models.ForeignKey(Region, on_delete=models.CASCADE, related_name="courts")
    name = models.CharField(max_length=255)
    address = EncryptedTextField(blank=True)
    tone = models.CharField(max_length=64, blank=True)
    note = EncryptedTextField(blank=True)
    source_url = models.TextField(blank=True)
    is_pending_create = models.BooleanField(default=False)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class RegionDocument(models.Model):
    id = models.CharField(max_length=64, primary_key=True)
    region = models.ForeignKey(Region, on_delete=models.CASCADE, related_name="documents")
    name = models.CharField(max_length=255)
    category = models.CharField(max_length=255, blank=True)
    updated_at = models.DateField()
    file = models.FileField(upload_to=region_document_upload_to, blank=True)

    class Meta:
        ordering = ["-updated_at", "name"]

    def __str__(self):
        return self.name


class ClientDocument(models.Model):
    id = models.CharField(max_length=64, primary_key=True)
    client = models.ForeignKey(Client, on_delete=models.CASCADE, related_name="documents")
    name = models.CharField(max_length=255)
    category = models.CharField(max_length=255, blank=True)
    updated_at = models.DateField()
    file = models.FileField(upload_to=client_document_upload_to, blank=True)

    class Meta:
        ordering = ["-updated_at", "name"]

    def __str__(self):
        return self.name


class ClientTask(models.Model):
    id = models.CharField(max_length=64, primary_key=True)
    client = models.ForeignKey(Client, on_delete=models.CASCADE, related_name="tasks")
    title = EncryptedTextField()
    description = EncryptedTextField(blank=True)
    due_date = models.DateField()
    created_at = models.DateField()
    updated_at = models.DateField()
    is_completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(null=True, blank=True)
    attachments = models.JSONField(default=list, blank=True)

    class Meta:
        ordering = ["due_date", "-updated_at", "id"]

    def __str__(self):
        return self.title


class ActivityLogEntry(models.Model):
    id = models.CharField(max_length=64, primary_key=True)
    kind = models.CharField(max_length=64)
    summary = EncryptedTextField()
    details = EncryptedTextField(blank=True)
    actor_name = EncryptedTextField(blank=True)
    actor_role = EncryptedTextField(blank=True)
    target_lawyer_id = models.CharField(max_length=64, blank=True)
    target_client_id = models.CharField(max_length=64, blank=True)
    related_lawyer_ids = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField()

    class Meta:
        ordering = ["-created_at", "-id"]

    def __str__(self):
        return self.summary
