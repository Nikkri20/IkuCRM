from django.conf import settings
from django.core.mail import send_mail


def send_lawyer_account_credentials_email(*, email, temporary_password, role, lawyer_name):
    subject = "IkuCRM account credentials"
    login_url = getattr(settings, "IKUCRM_APP_LOGIN_URL", "")
    message = (
        f"Hello, {lawyer_name}.\n\n"
        "An IkuCRM account has been issued for you.\n\n"
        f"Login: {email}\n"
        f"Temporary password: {temporary_password}\n"
        f"Role: {role}\n"
        f"Login URL: {login_url}\n\n"
        "Use this temporary password to request the confirmation code and sign in. "
        "If you did not expect this email, contact your workspace administrator."
    )

    sent_count = send_mail(
        subject,
        message,
        settings.DEFAULT_FROM_EMAIL,
        [email],
        fail_silently=False,
    )

    return {
        "sent": sent_count > 0,
        "recipient": email,
        "backend": settings.EMAIL_BACKEND,
    }
