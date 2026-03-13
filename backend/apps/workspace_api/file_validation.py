from pathlib import Path

from django.conf import settings
from rest_framework import serializers


ALLOWED_DOCUMENT_EXTENSIONS = {
    ".pdf",
    ".doc",
    ".docx",
    ".xls",
    ".xlsx",
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
    ".txt",
}

ALLOWED_DOCUMENT_CONTENT_TYPES = {
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "image/png",
    "image/jpeg",
    "image/webp",
    "text/plain",
}


def validate_workspace_document_file(uploaded_file):
    filename = str(getattr(uploaded_file, "name", "") or "").strip()
    extension = Path(filename).suffix.lower()
    if extension not in ALLOWED_DOCUMENT_EXTENSIONS:
        raise serializers.ValidationError("Unsupported file extension.")

    content_type = str(getattr(uploaded_file, "content_type", "") or "").lower()
    if content_type and content_type not in ALLOWED_DOCUMENT_CONTENT_TYPES:
        raise serializers.ValidationError("Unsupported file content type.")

    max_size = settings.WORKSPACE_DOCUMENT_MAX_UPLOAD_SIZE
    if getattr(uploaded_file, "size", 0) > max_size:
        raise serializers.ValidationError("File is too large.")

    return uploaded_file
