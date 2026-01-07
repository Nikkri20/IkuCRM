from django.contrib.auth import authenticate, get_user_model, login
from django.db import transaction
from django.utils.crypto import get_random_string

from .models import UserRoleProfile


AUTH_BOOTSTRAP = {
    "demoEmail": "demo@ikucrm.local",
    "demoPassword": "demo123",
    "codeLength": 6,
}

PENDING_LOGIN_EMAIL_KEY = "pending_login_email"
PENDING_LOGIN_CODE_KEY = "pending_login_code"
PENDING_LOGIN_USER_ID_KEY = "pending_login_user_id"
AUTH_EMAIL_KEY = "auth_email"
AUTHENTICATED_KEY = "is_demo_authenticated"
DEMO_LOGIN_CODE = "123456"


def get_auth_bootstrap():
    return dict(AUTH_BOOTSTRAP)


def is_demo_authenticated(session):
    return bool(session.get(AUTHENTICATED_KEY))


def get_request_user_profile(user):
    if not user or not user.is_authenticated:
        return None

    return getattr(user, "iku_profile", None)


def is_workspace_user_authenticated(user):
    profile = get_request_user_profile(user)
    return bool(profile and profile.is_active)


def _get_user_by_email(email):
    User = get_user_model()
    return User.objects.filter(email__iexact=email).first()


def issue_demo_login_code(request, email, password):
    user = _get_user_by_email(email)
    if user is None:
        return {
            "ok": False,
            "status": 400,
            "detail": "Invalid email or password.",
        }

    authenticated_user = authenticate(
        request=request,
        username=user.get_username(),
        password=password,
    )
    if authenticated_user is None:
        return {
            "ok": False,
            "status": 400,
            "detail": "Invalid email or password.",
        }

    profile = getattr(authenticated_user, "iku_profile", None)
    if not profile or not profile.is_active:
        return {
            "ok": False,
            "status": 403,
            "detail": "User account is not active in workspace.",
        }

    session = request.session
    session[PENDING_LOGIN_EMAIL_KEY] = email
    session[PENDING_LOGIN_CODE_KEY] = DEMO_LOGIN_CODE
    session[PENDING_LOGIN_USER_ID_KEY] = authenticated_user.pk
    return {"ok": True}


def verify_demo_login_code(request, email, code):
    session = request.session
    pending_email = session.get(PENDING_LOGIN_EMAIL_KEY)

    if pending_email and pending_email != email:
        return {
            "ok": False,
            "status": 400,
            "detail": "Email does not match requested login code.",
        }

    if code != DEMO_LOGIN_CODE:
        return {
            "ok": False,
            "status": 400,
            "detail": "Invalid confirmation code.",
        }

    pending_user_id = session.get(PENDING_LOGIN_USER_ID_KEY)
    user = get_user_model().objects.filter(pk=pending_user_id).first()
    if user is None:
        return {
            "ok": False,
            "status": 400,
            "detail": "Login code was not requested.",
        }

    profile = getattr(user, "iku_profile", None)
    if not profile or not profile.is_active:
        return {
            "ok": False,
            "status": 403,
            "detail": "User account is not active in workspace.",
        }

    login(request, user)
    session[AUTHENTICATED_KEY] = True
    session[AUTH_EMAIL_KEY] = email
    session.pop(PENDING_LOGIN_CODE_KEY, None)
    session.pop(PENDING_LOGIN_USER_ID_KEY, None)

    return {"ok": True}


def create_user_role_profile(user, role=UserRoleProfile.ROLE_LAWYER, lawyer=None):
    profile, _ = UserRoleProfile.objects.update_or_create(
        user=user,
        defaults={
            "role": role,
            "lawyer": lawyer,
            "is_active": True,
        },
    )
    return profile


def resolve_lawyer_role(lawyer, requested_role=""):
    if requested_role in {
        UserRoleProfile.ROLE_REGIONAL_LAWYER,
        UserRoleProfile.ROLE_LAWYER,
    }:
        return requested_role

    return (
        UserRoleProfile.ROLE_REGIONAL_LAWYER
        if lawyer.is_regional
        else UserRoleProfile.ROLE_LAWYER
    )


@transaction.atomic
def issue_lawyer_account(lawyer, role=""):
    User = get_user_model()
    resolved_role = resolve_lawyer_role(lawyer, role)
    temporary_password = get_random_string(16)
    email = str(lawyer.email or "").strip().lower()

    user, created = User.objects.update_or_create(
        email__iexact=email,
        defaults={
            "username": email,
            "email": email,
            "first_name": lawyer.full_name,
            "is_active": True,
        },
    )
    user.set_password(temporary_password)
    user.save(update_fields=["password"])

    profile = create_user_role_profile(
        user,
        role=resolved_role,
        lawyer=lawyer,
    )

    return {
        "user": user,
        "profile": profile,
        "created": created,
        "email": email,
        "temporaryPassword": temporary_password,
        "role": resolved_role,
        "lawyerId": lawyer.id,
    }
