import os
from pathlib import Path
from django.core.exceptions import ImproperlyConfigured

from .env import load_env_file


BASE_DIR = Path(__file__).resolve().parent.parent
load_env_file(BASE_DIR / ".env")


def csv_env(name, default):
    raw = os.getenv(name, default)
    return [item.strip() for item in raw.split(",") if item.strip()]


def bool_env(name, default=False):
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


SECRET_KEY = os.getenv("DJANGO_SECRET_KEY", "unsafe-dev-secret-key")
DEBUG = bool_env("DJANGO_DEBUG", True)
ALLOWED_HOSTS = csv_env("DJANGO_ALLOWED_HOSTS", "127.0.0.1,localhost")
DB_ENGINE = os.getenv("DB_ENGINE", "sqlite").strip().lower()
FIELD_ENCRYPTION_KEY = os.getenv("DJANGO_FIELD_ENCRYPTION_KEY", "").strip()
WORKSPACE_DOCUMENT_MAX_UPLOAD_SIZE = int(
    os.getenv("WORKSPACE_DOCUMENT_MAX_UPLOAD_SIZE", str(15 * 1024 * 1024))
)

if not DEBUG and SECRET_KEY == "unsafe-dev-secret-key":
    raise ImproperlyConfigured("DJANGO_SECRET_KEY must be set when DJANGO_DEBUG is false.")

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    "rest_framework",
    "drf_spectacular",
    "apps.auth_api",
    "apps.health",
    "apps.workspace_api",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

if DB_ENGINE == "postgres":
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": os.getenv("DB_NAME", "ikucrm"),
            "USER": os.getenv("DB_USER", "ikucrm"),
            "PASSWORD": os.getenv("DB_PASSWORD", "ikucrm"),
            "HOST": os.getenv("DB_HOST", "127.0.0.1"),
            "PORT": os.getenv("DB_PORT", "5432"),
        }
    }
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
        }
    }

AUTH_PASSWORD_VALIDATORS = []

LANGUAGE_CODE = "ru-ru"
TIME_ZONE = "Asia/Yekaterinburg"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

EMAIL_BACKEND = os.getenv(
    "DJANGO_EMAIL_BACKEND",
    "django.core.mail.backends.console.EmailBackend",
)
EMAIL_HOST = os.getenv("DJANGO_EMAIL_HOST", "localhost")
EMAIL_PORT = int(os.getenv("DJANGO_EMAIL_PORT", "25"))
EMAIL_HOST_USER = os.getenv("DJANGO_EMAIL_HOST_USER", "")
EMAIL_HOST_PASSWORD = os.getenv("DJANGO_EMAIL_HOST_PASSWORD", "")
EMAIL_USE_TLS = bool_env("DJANGO_EMAIL_USE_TLS", False)
EMAIL_USE_SSL = bool_env("DJANGO_EMAIL_USE_SSL", False)
DEFAULT_FROM_EMAIL = os.getenv("DJANGO_DEFAULT_FROM_EMAIL", "IkuCRM <noreply@ikucrm.local>")
IKUCRM_APP_LOGIN_URL = os.getenv("IKUCRM_APP_LOGIN_URL", "http://127.0.0.1:4173")

SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = os.getenv("DJANGO_SESSION_COOKIE_SAMESITE", "Lax")
SESSION_COOKIE_SECURE = bool_env("DJANGO_SESSION_COOKIE_SECURE", not DEBUG)

# Frontend API client reads csrftoken from the cookie, so it cannot be HttpOnly.
CSRF_COOKIE_HTTPONLY = False
CSRF_COOKIE_SAMESITE = os.getenv("DJANGO_CSRF_COOKIE_SAMESITE", "Lax")
CSRF_COOKIE_SECURE = bool_env("DJANGO_CSRF_COOKIE_SECURE", not DEBUG)

SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = os.getenv("DJANGO_SECURE_REFERRER_POLICY", "same-origin")
SECURE_CROSS_ORIGIN_OPENER_POLICY = os.getenv(
    "DJANGO_SECURE_CROSS_ORIGIN_OPENER_POLICY",
    "same-origin",
)
X_FRAME_OPTIONS = os.getenv("DJANGO_X_FRAME_OPTIONS", "DENY")

SECURE_SSL_REDIRECT = bool_env("DJANGO_SECURE_SSL_REDIRECT", False)
SECURE_HSTS_SECONDS = int(os.getenv("DJANGO_SECURE_HSTS_SECONDS", "0"))
SECURE_HSTS_INCLUDE_SUBDOMAINS = bool_env("DJANGO_SECURE_HSTS_INCLUDE_SUBDOMAINS", False)
SECURE_HSTS_PRELOAD = bool_env("DJANGO_SECURE_HSTS_PRELOAD", False)

SECURE_PROXY_SSL_HEADER_NAME = os.getenv("DJANGO_SECURE_PROXY_SSL_HEADER_NAME", "").strip()
SECURE_PROXY_SSL_HEADER_VALUE = os.getenv("DJANGO_SECURE_PROXY_SSL_HEADER_VALUE", "https").strip()
if SECURE_PROXY_SSL_HEADER_NAME:
    SECURE_PROXY_SSL_HEADER = (
        SECURE_PROXY_SSL_HEADER_NAME,
        SECURE_PROXY_SSL_HEADER_VALUE,
    )

CORS_ALLOW_CREDENTIALS = True
CORS_ALLOWED_ORIGINS = csv_env(
    "DJANGO_CORS_ALLOWED_ORIGINS",
    "http://127.0.0.1:4173,http://localhost:4173",
)
CSRF_TRUSTED_ORIGINS = csv_env(
    "DJANGO_CSRF_TRUSTED_ORIGINS",
    "http://127.0.0.1:4173,http://localhost:4173",
)

REST_FRAMEWORK = {
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_RENDERER_CLASSES": [
        "rest_framework.renderers.JSONRenderer",
    ],
    "DEFAULT_PARSER_CLASSES": [
        "rest_framework.parsers.JSONParser",
    ],
}

SPECTACULAR_SETTINGS = {
    "TITLE": "IkuCRM API",
    "DESCRIPTION": (
        "Django REST API для рабочего пространства IkuCRM. "
        "Включает начальную загрузку авторизации и рабочего пространства, задачи, адвокатов, "
        "документы, справочник судов, обновление аккаунта и загрузку файлов."
    ),
    "VERSION": "0.1.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "SWAGGER_UI_SETTINGS": {
        "deepLinking": True,
        "displayRequestDuration": True,
        "filter": True,
        "persistAuthorization": True,
        "docExpansion": "list",
        "defaultModelsExpandDepth": 2,
    },
    "TAGS": [
        {"name": "workspace", "description": "Первичная загрузка данных при открытии рабочего пространства."},
        {"name": "workspace-account", "description": "Просмотр и изменение данных своего аккаунта."},
        {"name": "workspace-clients", "description": "Управление клиентами: создание, редактирование, назначение адвоката, удаление."},
        {"name": "workspace-documents", "description": "Загрузка, просмотр, скачивание и удаление документов клиентов и регионов."},
        {"name": "workspace-courts", "description": "Ведение справочника судов по регионам: добавление, сохранение, удаление."},
        {"name": "workspace-lawyers", "description": "Управление адвокатами: создание, аккаунты, регионы, подчинённые, статусы."},
        {"name": "workspace-tasks", "description": "Задачи клиентов: создание, изменение, завершение, удаление, просмотр по датам."},
        {"name": "workspace-activity", "description": "Журнал действий в системе с фильтрацией по роли текущего пользователя."},
    ],
}
