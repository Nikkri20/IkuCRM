from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from drf_spectacular.utils import OpenApiExample, extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from .services import (
    get_auth_bootstrap,
    issue_demo_login_code,
    verify_demo_login_code,
)
from .serializers import (
    AuthBootstrapSerializer,
    AuthStatusSerializer,
    RequestLoginCodeSerializer,
    VerifyLoginCodeSerializer,
)


@method_decorator(ensure_csrf_cookie, name="dispatch")
class AuthBootstrapView(APIView):
    authentication_classes = []
    permission_classes = []

    @extend_schema(
        tags=["auth"],
        summary="Состояние сессии",
        description=(
            "Первый запрос, который делает фронтенд при открытии страницы входа. "
            "Возвращает: вошёл ли пользователь уже в систему и доступные режимы входа. "
            "Также устанавливает CSRF-куку, без которой последующие POST-запросы не пройдут."
        ),
        responses={200: AuthBootstrapSerializer},
        examples=[
            OpenApiExample(
                "Auth bootstrap",
                value=get_auth_bootstrap(),
            )
        ],
    )
    def get(self, request):
        return Response(get_auth_bootstrap())


class RequestLoginCodeView(APIView):
    authentication_classes = []
    permission_classes = []

    @extend_schema(
        tags=["auth"],
        summary="Запросить код входа",
        description=(
            "Принимает email и пароль. Если данные верны — отправляет одноразовый "
            "числовой код на электронную почту пользователя. "
            "Код действует ограниченное время и используется для подтверждения входа."
        ),
        request=RequestLoginCodeSerializer,
        responses={200: AuthStatusSerializer},
    )
    def post(self, request):
        serializer = RequestLoginCodeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = issue_demo_login_code(
            request,
            serializer.validated_data["email"],
            serializer.validated_data["password"],
        )

        if not result["ok"]:
            return Response(
                {"detail": result["detail"]},
                status=result["status"],
            )

        return Response({"ok": True})


class VerifyLoginCodeView(APIView):
    authentication_classes = []
    permission_classes = []

    @extend_schema(
        tags=["auth"],
        summary="Подтвердить код входа",
        description=(
            "Принимает email и код из письма. Если код верный — открывает сессию "
            "пользователя (устанавливает session-куку). После этого пользователь "
            "считается авторизованным и может обращаться к эндпоинтам рабочего пространства."
        ),
        request=VerifyLoginCodeSerializer,
        responses={200: AuthStatusSerializer},
    )
    def post(self, request):
        serializer = VerifyLoginCodeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = verify_demo_login_code(
            request,
            serializer.validated_data["email"],
            serializer.validated_data["code"],
        )

        if not result["ok"]:
            return Response(
                {"detail": result["detail"]},
                status=result["status"],
            )

        return Response({"ok": True})
