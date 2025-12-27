from django.conf import settings
from drf_spectacular.utils import OpenApiExample, extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import HealthCheckSerializer


class HealthCheckView(APIView):
    authentication_classes = []
    permission_classes = []

    @extend_schema(
        tags=["system"],
        summary="Проверка работоспособности сервера",
        description=(
            "Возвращает статус «ok», если сервер запущен и отвечает на запросы. "
            "Используется системами мониторинга и балансировщиками нагрузки, "
            "чтобы понять, жив ли бэкенд."
        ),
        responses={200: HealthCheckSerializer},
        examples=[
            OpenApiExample(
                "Health response",
                value={
                    "status": "ok",
                    "service": "ikucrm-backend",
                    "debug": True,
                },
            )
        ],
    )
    def get(self, request):
        return Response(
            {
                "status": "ok",
                "service": "ikucrm-backend",
                "debug": settings.DEBUG,
            }
        )
