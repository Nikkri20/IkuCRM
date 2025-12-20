from django.urls import include, path


urlpatterns = [
    path("", include("apps.auth_api.urls")),
    path("", include("apps.health.urls")),
    path("", include("apps.workspace_api.urls")),
]
