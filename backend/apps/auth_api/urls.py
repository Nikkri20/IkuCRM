from django.urls import path

from .views import AuthBootstrapView, RequestLoginCodeView, VerifyLoginCodeView


urlpatterns = [
    path("auth/bootstrap", AuthBootstrapView.as_view(), name="auth-bootstrap"),
    path("auth/request-code", RequestLoginCodeView.as_view(), name="auth-request-code"),
    path("auth/verify-code", VerifyLoginCodeView.as_view(), name="auth-verify-code"),
]
