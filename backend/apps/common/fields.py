import base64
import hashlib
from functools import lru_cache

from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.db import models


ENCRYPTED_PREFIX = "enc::"


def _normalize_field_encryption_key(raw_key):
    normalized = str(raw_key or "").strip()
    if not normalized:
        return ""
    return normalized


def _derive_fernet_key(secret):
    digest = hashlib.sha256(str(secret or "").encode("utf-8")).digest()
    return base64.urlsafe_b64encode(digest)


@lru_cache(maxsize=1)
def get_field_fernet():
    explicit_key = _normalize_field_encryption_key(
        getattr(settings, "FIELD_ENCRYPTION_KEY", "")
    )

    if explicit_key:
        try:
            return Fernet(explicit_key.encode("utf-8"))
        except (ValueError, TypeError) as exc:
            raise ImproperlyConfigured(
                "FIELD_ENCRYPTION_KEY must be a valid Fernet key."
            ) from exc

    secret_key = getattr(settings, "SECRET_KEY", "")
    if not secret_key:
        raise ImproperlyConfigured(
            "FIELD_ENCRYPTION_KEY or SECRET_KEY is required for encrypted model fields."
        )

    return Fernet(_derive_fernet_key(secret_key))


class EncryptedTextField(models.TextField):
    description = "TextField encrypted with Fernet"

    def deconstruct(self):
        name, path, args, kwargs = super().deconstruct()
        return name, path, args, kwargs

    def _is_encrypted_value(self, value):
        return isinstance(value, str) and value.startswith(ENCRYPTED_PREFIX)

    def _encrypt(self, value):
        if value in {None, ""}:
            return value
        if self._is_encrypted_value(value):
            return value
        token = get_field_fernet().encrypt(str(value).encode("utf-8")).decode("utf-8")
        return f"{ENCRYPTED_PREFIX}{token}"

    def _decrypt(self, value):
        if value in {None, ""}:
            return value
        if not self._is_encrypted_value(value):
            return value

        token = value[len(ENCRYPTED_PREFIX) :]
        try:
            return get_field_fernet().decrypt(token.encode("utf-8")).decode("utf-8")
        except InvalidToken as exc:
            raise ImproperlyConfigured(
                "Unable to decrypt model field value. Check FIELD_ENCRYPTION_KEY."
            ) from exc

    def get_prep_value(self, value):
        prepared = super().get_prep_value(value)
        return self._encrypt(prepared)

    def from_db_value(self, value, expression, connection):
        return self._decrypt(value)

    def to_python(self, value):
        value = super().to_python(value)
        return self._decrypt(value)
