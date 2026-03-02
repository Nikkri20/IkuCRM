from datetime import date

from django.http import FileResponse
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.authentication import SessionAuthentication
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from .client_mutations import (
    add_region_court_from_payload,
    assign_subordinate_lawyer_from_payload,
    bind_workspace_mutation_user,
    complete_client_task_from_payload,
    create_workspace_activity_log_entry,
    create_client_from_payload,
    create_client_task_from_payload,
    create_lawyer_from_payload,
    delete_lawyer_from_payload,
    delete_client_from_payload,
    delete_client_task_from_payload,
    delete_region_court_from_payload,
    discard_pending_new_courts_from_payload,
    issue_lawyer_account_from_payload,
    remove_client_document_from_payload,
    remove_pending_court_from_payload,
    remove_region_document_from_payload,
    remove_subordinate_lawyer_from_payload,
    reset_workspace_mutation_user,
    save_region_court_from_payload,
    toggle_lawyer_region_from_payload,
    upload_client_document_from_payload,
    upload_region_document_from_payload,
    update_account_from_payload,
    update_client_lawyer_from_payload,
    update_client_profile_from_payload,
    update_client_task_from_payload,
    update_lawyer_regional_status_from_payload,
)
from .permissions import IsWorkspaceSessionAuthenticated
from .policies import WorkspaceAccessPolicy
from .models import ClientDocument, RegionDocument
from .serializers import (
    AddRegionCourtRequestSerializer,
    AssignSubordinateLawyerRequestSerializer,
    CompleteClientTaskRequestSerializer,
    CreateClientTaskRequestSerializer,
    CreateClientRequestSerializer,
    CreateLawyerRequestSerializer,
    DeleteClientTaskRequestSerializer,
    DeleteClientRequestSerializer,
    DeleteLawyerRequestSerializer,
    DeleteRegionCourtRequestSerializer,
    DiscardPendingNewCourtsRequestSerializer,
    IssueLawyerAccountRequestSerializer,
    RemoveClientDocumentRequestSerializer,
    RemovePendingCourtRequestSerializer,
    RemoveRegionDocumentRequestSerializer,
    RemoveSubordinateLawyerRequestSerializer,
    SaveRegionCourtRequestSerializer,
    ToggleLawyerRegionRequestSerializer,
    UploadClientDocumentRequestSerializer,
    UploadRegionDocumentRequestSerializer,
    UpdateAccountRequestSerializer,
    UpdateClientTaskRequestSerializer,
    UpdateClientLawyerRequestSerializer,
    UpdateClientProfileRequestSerializer,
    UpdateLawyerRegionalStatusRequestSerializer,
    WorkspaceActivityListSerializer,
    WorkspaceBootstrapSerializer,
    WorkspaceClientDocumentsDirectorySerializer,
    WorkspaceClientProfilesDirectorySerializer,
    WorkspaceClientsListSerializer,
    WorkspaceClientMutationPatchSerializer,
    WorkspaceLawyersListSerializer,
    WorkspaceRegionCourtsDirectorySerializer,
    WorkspaceRegionDocumentsDirectorySerializer,
    WorkspaceShellBootstrapSerializer,
    WorkspaceTasksRangeSerializer,
)
from .services import (
    build_workspace_activity_list_payload,
    build_workspace_client_documents_payload,
    build_workspace_client_profiles_payload,
    build_workspace_clients_list_payload,
    build_workspace_lawyers_list_payload,
    build_workspace_region_courts_payload,
    build_workspace_region_documents_payload,
    build_workspace_shell_payload,
    build_workspace_tasks_range_payload,
    get_workspace_bootstrap_payload,
)


class WorkspaceApiView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsWorkspaceSessionAuthenticated]

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        self._workspace_mutation_user_token = bind_workspace_mutation_user(request.user)

    def finalize_response(self, request, response, *args, **kwargs):
        token = getattr(self, "_workspace_mutation_user_token", None)
        if token is not None:
            reset_workspace_mutation_user(token)
            self._workspace_mutation_user_token = None

        return super().finalize_response(request, response, *args, **kwargs)

    def enforce_workspace_action(self, action, payload=None):
        policy = WorkspaceAccessPolicy.from_user(self.request.user)
        if not policy.can_perform(action, payload):
            raise PermissionDenied("This role cannot perform this workspace action.")


def _get_int_query(request, name, default):
    raw_value = request.query_params.get(name, default)
    try:
        return int(raw_value)
    except (TypeError, ValueError):
        raise ValidationError({name: ["Expected an integer."]})


def _get_csv_query(request, name):
    raw_value = request.query_params.get(name, "")
    return [
        item.strip()
        for item in str(raw_value or "").split(",")
        if item.strip()
    ]


def _get_date_query(request, name):
    raw_value = request.query_params.get(name, "")
    if not raw_value:
        return None
    try:
        return date.fromisoformat(raw_value)
    except ValueError:
        raise ValidationError({name: ["Expected ISO date in YYYY-MM-DD format."]})


@method_decorator(ensure_csrf_cookie, name="dispatch")
class WorkspaceBootstrapView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace"],
        summary="Полные данные рабочего пространства",
        description=(
            "Возвращает всё сразу одним запросом: профиль пользователя, список клиентов, "
            "адвокатов, задач и судов. Удобно для небольших данных, но при большом объёме "
            "лучше использовать отдельные эндпоинты /shell, /list и /range."
        ),
        responses={200: WorkspaceBootstrapSerializer},
    )
    def get(self, request):
        return Response(get_workspace_bootstrap_payload(request.user))


class WorkspaceShellBootstrapView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace"],
        summary="Базовые данные для отрисовки интерфейса",
        description=(
            "Лёгкий запрос для первичной загрузки интерфейса: возвращает профиль текущего "
            "пользователя, его роль и базовые настройки рабочего пространства. "
            "Не включает списки клиентов, адвокатов и задач — они подгружаются отдельно."
        ),
        responses={200: WorkspaceShellBootstrapSerializer},
    )
    def get(self, request):
        return Response(build_workspace_shell_payload(request.user))


class WorkspaceClientsListView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-clients"],
        summary="Список клиентов",
        description=(
            "Возвращает постраничный список клиентов, доступных текущему пользователю. "
            "Адвокат видит только своих клиентов, управляющий — всех. "
            "Используйте limit и offset для постраничной навигации."
        ),
        parameters=[
            OpenApiParameter("limit", int, OpenApiParameter.QUERY, description="Сколько клиентов вернуть за один запрос (от 1 до 100, по умолчанию 50)."),
            OpenApiParameter("offset", int, OpenApiParameter.QUERY, description="Сколько клиентов пропустить от начала списка (для постраничной навигации)."),
        ],
        responses={200: WorkspaceClientsListSerializer},
    )
    def get(self, request):
        return Response(
            build_workspace_clients_list_payload(
                request.user,
                limit=_get_int_query(request, "limit", 50),
                offset=_get_int_query(request, "offset", 0),
            )
        )


class WorkspaceLawyersListView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-lawyers"],
        summary="Список адвокатов",
        description=(
            "Возвращает постраничный список адвокатов рабочего пространства. "
            "Управляющий видит всех, адвокат — только себя и своих подчинённых."
        ),
        parameters=[
            OpenApiParameter("limit", int, OpenApiParameter.QUERY, description="Сколько адвокатов вернуть за один запрос (от 1 до 100, по умолчанию 50)."),
            OpenApiParameter("offset", int, OpenApiParameter.QUERY, description="Сколько адвокатов пропустить от начала списка (для постраничной навигации)."),
        ],
        responses={200: WorkspaceLawyersListSerializer},
    )
    def get(self, request):
        return Response(
            build_workspace_lawyers_list_payload(
                request.user,
                limit=_get_int_query(request, "limit", 50),
                offset=_get_int_query(request, "offset", 0),
            )
        )


class WorkspaceClientProfilesListView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-clients"],
        summary="Профили клиентов",
        description=(
            "Возвращает подробные профили клиентов: ФИО, контакты, регион, статус и прикреплённый адвокат. "
            "Можно запросить профили конкретных клиентов, передав их ID через запятую в параметре clientIds. "
            "Без параметра — возвращаются профили всех доступных клиентов."
        ),
        parameters=[OpenApiParameter("clientIds", str, OpenApiParameter.QUERY, description="ID клиентов через запятую, например: 1,2,3. Если не указан — возвращаются все доступные.")],
        responses={200: WorkspaceClientProfilesDirectorySerializer},
    )
    def get(self, request):
        return Response(
            build_workspace_client_profiles_payload(
                request.user,
                client_ids=_get_csv_query(request, "clientIds"),
            )
        )


class WorkspaceClientDocumentsListView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-documents"],
        summary="Документы клиентов",
        description=(
            "Возвращает список документов, прикреплённых к клиентам. "
            "Для скачивания файла используйте отдельный эндпоинт /documents/{id}/download. "
            "Можно отфильтровать по конкретным клиентам через параметр clientIds."
        ),
        parameters=[OpenApiParameter("clientIds", str, OpenApiParameter.QUERY, description="ID клиентов через запятую, например: 1,2,3. Если не указан — возвращаются документы всех доступных клиентов.")],
        responses={200: WorkspaceClientDocumentsDirectorySerializer},
    )
    def get(self, request):
        return Response(
            build_workspace_client_documents_payload(
                request.user,
                client_ids=_get_csv_query(request, "clientIds"),
            )
        )


class WorkspaceRegionCourtsListView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-courts"],
        summary="Справочник судов по регионам",
        description=(
            "Возвращает список судов из справочника по регионам, доступным текущему пользователю. "
            "Суды делятся на сохранённые и ожидающие подтверждения. "
            "Можно запросить суды конкретных регионов через параметр regionIdents."
        ),
        parameters=[OpenApiParameter("regionIdents", str, OpenApiParameter.QUERY, description="Идентификаторы регионов через запятую, например: msk,spb. Если не указан — возвращаются суды всех доступных регионов.")],
        responses={200: WorkspaceRegionCourtsDirectorySerializer},
    )
    def get(self, request):
        return Response(
            build_workspace_region_courts_payload(
                request.user,
                region_idents=_get_csv_query(request, "regionIdents"),
            )
        )


class WorkspaceRegionDocumentsListView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-documents"],
        summary="Региональные документы",
        description=(
            "Возвращает список документов, прикреплённых к регионам. "
            "Это общие документы по региону (не привязанные к конкретному клиенту). "
            "Для скачивания файла используйте /regions/documents/{id}/download."
        ),
        parameters=[OpenApiParameter("regionIdents", str, OpenApiParameter.QUERY, description="Идентификаторы регионов через запятую, например: msk,spb. Если не указан — возвращаются документы всех доступных регионов.")],
        responses={200: WorkspaceRegionDocumentsDirectorySerializer},
    )
    def get(self, request):
        return Response(
            build_workspace_region_documents_payload(
                request.user,
                region_idents=_get_csv_query(request, "regionIdents"),
            )
        )


class WorkspaceTasksRangeView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-tasks"],
        summary="Задачи за период",
        description=(
            "Возвращает задачи клиентов за указанный промежуток дат. "
            "Если даты не указаны — возвращаются все задачи без ограничения по дате. "
            "Адвокат видит только задачи своих клиентов."
        ),
        parameters=[
            OpenApiParameter("dateFrom", str, OpenApiParameter.QUERY, description="Начало периода включительно, формат YYYY-MM-DD. Например: 2025-01-01."),
            OpenApiParameter("dateTo", str, OpenApiParameter.QUERY, description="Конец периода включительно, формат YYYY-MM-DD. Например: 2025-12-31."),
            OpenApiParameter("limit", int, OpenApiParameter.QUERY, description="Сколько задач вернуть за один запрос (от 1 до 100, по умолчанию 100)."),
            OpenApiParameter("offset", int, OpenApiParameter.QUERY, description="Сколько задач пропустить от начала списка (для постраничной навигации)."),
        ],
        responses={200: WorkspaceTasksRangeSerializer},
    )
    def get(self, request):
        return Response(
            build_workspace_tasks_range_payload(
                request.user,
                date_from=_get_date_query(request, "dateFrom"),
                date_to=_get_date_query(request, "dateTo"),
                limit=_get_int_query(request, "limit", 100),
                offset=_get_int_query(request, "offset", 0),
            )
        )


class WorkspaceActivityListView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-activity"],
        summary="Журнал активности",
        description=(
            "Возвращает историю действий в рабочем пространстве: кто, что и когда сделал. "
            "Управляющий видит все действия, адвокат — только действия в рамках своих клиентов и региона."
        ),
        parameters=[
            OpenApiParameter("limit", int, OpenApiParameter.QUERY, description="Сколько записей вернуть за один запрос (от 1 до 100, по умолчанию 50)."),
            OpenApiParameter("offset", int, OpenApiParameter.QUERY, description="Сколько записей пропустить от начала (для постраничной навигации)."),
        ],
        responses={200: WorkspaceActivityListSerializer},
    )
    def get(self, request):
        return Response(
            build_workspace_activity_list_payload(
                request.user,
                limit=_get_int_query(request, "limit", 50),
                offset=_get_int_query(request, "offset", 0),
            )
        )


class WorkspaceCreateClientView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-clients"],
        summary="Создать клиента",
        description="Добавляет нового клиента в рабочее пространство. Доступно управляющему и адвокату в рамках своего региона.",
        request=CreateClientRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = CreateClientRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("client.create", serializer.validated_data)
        return Response(create_client_from_payload(serializer.validated_data))


class WorkspaceUpdateAccountView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-account"],
        summary="Обновить данные своего аккаунта",
        description="Изменяет данные профиля текущего авторизованного пользователя: имя, email и другие настройки аккаунта.",
        request=UpdateAccountRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = UpdateAccountRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("account.update", serializer.validated_data)
        return Response(update_account_from_payload(serializer.validated_data))


class WorkspaceUpdateClientProfileView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-clients"],
        summary="Обновить профиль клиента",
        description="Изменяет данные клиента: ФИО, контактные данные, регион и другую информацию карточки.",
        request=UpdateClientProfileRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = UpdateClientProfileRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("client.update", serializer.validated_data)
        return Response(update_client_profile_from_payload(serializer.validated_data))


class WorkspaceDeleteClientView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-clients"],
        summary="Удалить клиента",
        description="Удаляет клиента и все связанные с ним данные. Действие необратимо. Доступно только управляющему.",
        request=DeleteClientRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = DeleteClientRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("client.delete", serializer.validated_data)
        return Response(delete_client_from_payload(serializer.validated_data))


class WorkspaceUpdateClientLawyerView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-clients"],
        summary="Назначить адвоката клиенту",
        description="Закрепляет адвоката за клиентом или меняет уже назначенного. После смены адвокат получит доступ к данному клиенту.",
        request=UpdateClientLawyerRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = UpdateClientLawyerRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("client.lawyer.update", serializer.validated_data)
        return Response(update_client_lawyer_from_payload(serializer.validated_data))


class WorkspaceRemoveClientDocumentView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-documents"],
        summary="Удалить документ клиента",
        description="Удаляет документ из карточки клиента и физически стирает файл с сервера. Действие необратимо.",
        request=RemoveClientDocumentRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = RemoveClientDocumentRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("client.document.delete", serializer.validated_data)
        return Response(remove_client_document_from_payload(serializer.validated_data))


class WorkspaceUploadClientDocumentView(WorkspaceApiView):
    parser_classes = [MultiPartParser, FormParser]

    @extend_schema(
        tags=["workspace-documents"],
        summary="Загрузить документ клиента",
        description="Прикрепляет файл к карточке клиента. Запрос отправляется как multipart/form-data. Максимальный размер файла — 15 МБ.",
        request=UploadClientDocumentRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = UploadClientDocumentRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("client.document.upload", serializer.validated_data)
        return Response(upload_client_document_from_payload(serializer.validated_data))


class WorkspaceDownloadClientDocumentView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-documents"],
        summary="Скачать документ клиента",
        description="Возвращает файл документа клиента для скачивания. Доступ разрешён только если текущий пользователь имеет право видеть данного клиента.",
        responses={(200, "application/octet-stream"): OpenApiTypes.BINARY},
    )
    def get(self, request, document_id):
        document = get_object_or_404(
            ClientDocument.objects.select_related("client", "client__profile__lawyer"),
            pk=document_id,
        )
        policy = WorkspaceAccessPolicy.from_user(request.user)
        if not policy.can_access_client_id(document.client_id):
            raise PermissionDenied("This role cannot download this client document.")

        file_field = document.file
        if not file_field:
            raise ValidationError({"document": ["Document file is missing."]})

        client = document.client
        related_lawyer_id = getattr(getattr(client, "profile", None), "lawyer_id", "") or ""
        create_workspace_activity_log_entry(
            "client_document_downloaded",
            f"Downloaded document '{document.name or 'Document'}'",
            f"Document downloaded from client {client.full_name}.",
            target_client_id=client.id,
            target_lawyer_id=related_lawyer_id,
            related_lawyer_ids=[related_lawyer_id] if related_lawyer_id else [],
        )

        return FileResponse(
            file_field.open("rb"),
            as_attachment=True,
            filename=document.name,
        )


class WorkspaceRemoveRegionDocumentView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-documents"],
        summary="Удалить документ региона",
        description="Удаляет региональный документ и физически стирает файл с сервера. Действие необратимо.",
        request=RemoveRegionDocumentRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = RemoveRegionDocumentRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("region.document.delete", serializer.validated_data)
        return Response(remove_region_document_from_payload(serializer.validated_data))


class WorkspaceUploadRegionDocumentView(WorkspaceApiView):
    parser_classes = [MultiPartParser, FormParser]

    @extend_schema(
        tags=["workspace-documents"],
        summary="Загрузить документ региона",
        description="Прикрепляет файл к региону (не к конкретному клиенту). Запрос отправляется как multipart/form-data. Максимальный размер файла — 15 МБ.",
        request=UploadRegionDocumentRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = UploadRegionDocumentRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("region.document.upload", serializer.validated_data)
        return Response(upload_region_document_from_payload(serializer.validated_data))


class WorkspaceDownloadRegionDocumentView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-documents"],
        summary="Скачать документ региона",
        description="Возвращает файл регионального документа для скачивания. Доступ разрешён только если текущий пользователь работает с данным регионом.",
        responses={(200, "application/octet-stream"): OpenApiTypes.BINARY},
    )
    def get(self, request, document_id):
        document = get_object_or_404(
            RegionDocument.objects.select_related("region").prefetch_related("region__lawyers"),
            pk=document_id,
        )
        policy = WorkspaceAccessPolicy.from_user(request.user)
        if not policy.can_access_region_ident(document.region_id):
            raise PermissionDenied("This role cannot download this region document.")

        file_field = document.file
        if not file_field:
            raise ValidationError({"document": ["Document file is missing."]})

        region = document.region
        related_lawyer_ids = list(region.lawyers.values_list("id", flat=True))
        create_workspace_activity_log_entry(
            "region_document_downloaded",
            f"Downloaded region document '{document.name or 'Document'}'",
            f"Document downloaded from region {region.name}.",
            target_lawyer_id=related_lawyer_ids[0] if related_lawyer_ids else "",
            related_lawyer_ids=related_lawyer_ids,
        )

        return FileResponse(
            file_field.open("rb"),
            as_attachment=True,
            filename=document.name,
        )


class WorkspaceDiscardPendingNewCourtsView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-courts"],
        summary="Отменить все суды на рассмотрении",
        description="Удаляет все суды, которые добавлены в регион, но ещё не сохранены в справочник. Используется для сброса несохранённых изменений.",
        request=DiscardPendingNewCourtsRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = DiscardPendingNewCourtsRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("court.pending.discard", serializer.validated_data)
        return Response(discard_pending_new_courts_from_payload(serializer.validated_data))


class WorkspaceRemovePendingCourtView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-courts"],
        summary="Удалить суд на рассмотрении",
        description="Убирает один конкретный суд из списка ожидающих подтверждения. В отличие от discard, удаляет не всё, а только указанный суд.",
        request=RemovePendingCourtRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = RemovePendingCourtRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("court.pending.delete", serializer.validated_data)
        return Response(remove_pending_court_from_payload(serializer.validated_data))


class WorkspaceSaveRegionCourtView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-courts"],
        summary="Сохранить суд в справочник",
        description="Сохраняет изменения суда в официальный справочник региона: название, адрес и другие данные. После сохранения суд становится видим всем пользователям региона.",
        request=SaveRegionCourtRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = SaveRegionCourtRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("court.update", serializer.validated_data)
        return Response(save_region_court_from_payload(serializer.validated_data))


class WorkspaceDeleteRegionCourtView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-courts"],
        summary="Удалить суд из справочника",
        description="Полностью удаляет суд из справочника региона. Действие необратимо. Доступно только управляющему.",
        request=DeleteRegionCourtRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = DeleteRegionCourtRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("court.delete", serializer.validated_data)
        return Response(delete_region_court_from_payload(serializer.validated_data))


class WorkspaceAddRegionCourtView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-courts"],
        summary="Добавить новый суд (на рассмотрение)",
        description="Создаёт новый суд в статусе «ожидает подтверждения». Чтобы суд попал в официальный справочник, его нужно дополнительно сохранить через /courts/update.",
        request=AddRegionCourtRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = AddRegionCourtRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("court.create", serializer.validated_data)
        return Response(add_region_court_from_payload(serializer.validated_data))


class WorkspaceCreateLawyerView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-lawyers"],
        summary="Создать адвоката",
        description="Добавляет нового адвоката в рабочее пространство. Аккаунт для входа в систему выдаётся отдельно через /lawyers/accounts/issue.",
        request=CreateLawyerRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = CreateLawyerRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("lawyer.create", serializer.validated_data)
        try:
            return Response(create_lawyer_from_payload(serializer.validated_data))
        except ValueError as error:
            raise ValidationError({"draft": [str(error)]}) from error


class WorkspaceDeleteLawyerView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-lawyers"],
        summary="Удалить адвоката",
        description="Удаляет адвоката из рабочего пространства вместе с его учётной записью. Клиенты адвоката останутся, но потеряют привязку. Действие необратимо.",
        request=DeleteLawyerRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = DeleteLawyerRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("lawyer.delete", serializer.validated_data)
        return Response(delete_lawyer_from_payload(serializer.validated_data))


class WorkspaceIssueLawyerAccountView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-lawyers"],
        summary="Создать учётную запись для адвоката",
        description="Создаёт аккаунт в системе для уже существующего адвоката и отправляет ему данные для входа на email. После этого адвокат сможет войти в систему самостоятельно.",
        request=IssueLawyerAccountRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = IssueLawyerAccountRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("lawyer.account.issue", serializer.validated_data)
        return Response(issue_lawyer_account_from_payload(serializer.validated_data))


class WorkspaceUpdateLawyerRegionalStatusView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-lawyers"],
        summary="Изменить статус адвоката в регионе",
        description="Меняет статус адвоката в конкретном регионе (например, активен / неактивен / в отпуске). Влияет на отображение адвоката в региональных списках.",
        request=UpdateLawyerRegionalStatusRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = UpdateLawyerRegionalStatusRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("lawyer.regional_status", serializer.validated_data)
        return Response(update_lawyer_regional_status_from_payload(serializer.validated_data))


class WorkspaceToggleLawyerRegionView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-lawyers"],
        summary="Добавить / убрать регион у адвоката",
        description="Добавляет регион в список регионов адвоката или убирает его, если регион уже привязан. Адвокат видит клиентов и документы только своих регионов.",
        request=ToggleLawyerRegionRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = ToggleLawyerRegionRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("lawyer.region.toggle", serializer.validated_data)
        return Response(toggle_lawyer_region_from_payload(serializer.validated_data))


class WorkspaceAssignSubordinateLawyerView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-lawyers"],
        summary="Добавить подчинённого адвоката",
        description="Назначает одного адвоката подчинённым другому. Управляющий адвокат будет видеть клиентов и задачи своих подчинённых.",
        request=AssignSubordinateLawyerRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = AssignSubordinateLawyerRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("lawyer.subordinate.assign", serializer.validated_data)
        return Response(assign_subordinate_lawyer_from_payload(serializer.validated_data))


class WorkspaceRemoveSubordinateLawyerView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-lawyers"],
        summary="Убрать подчинённого адвоката",
        description="Разрывает связь подчинения между двумя адвокатами. Адвокат перестаёт быть подчинённым, но остаётся в системе.",
        request=RemoveSubordinateLawyerRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = RemoveSubordinateLawyerRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("lawyer.subordinate.remove", serializer.validated_data)
        return Response(remove_subordinate_lawyer_from_payload(serializer.validated_data))


class WorkspaceCreateClientTaskView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-tasks"],
        summary="Создать задачу клиента",
        description="Создаёт новую задачу и привязывает её к клиенту. Задача отображается в органайзере на указанную дату.",
        request=CreateClientTaskRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = CreateClientTaskRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("task.create", serializer.validated_data)
        return Response(create_client_task_from_payload(serializer.validated_data))


class WorkspaceUpdateClientTaskView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-tasks"],
        summary="Изменить задачу клиента",
        description="Обновляет текст, дату или другие параметры существующей задачи клиента.",
        request=UpdateClientTaskRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = UpdateClientTaskRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("task.update", serializer.validated_data)
        return Response(update_client_task_from_payload(serializer.validated_data))


class WorkspaceCompleteClientTaskView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-tasks"],
        summary="Отметить задачу выполненной",
        description="Переводит задачу в статус «выполнена» с фиксацией даты и времени завершения.",
        request=CompleteClientTaskRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = CompleteClientTaskRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("task.complete", serializer.validated_data)
        return Response(complete_client_task_from_payload(serializer.validated_data))


class WorkspaceDeleteClientTaskView(WorkspaceApiView):
    @extend_schema(
        tags=["workspace-tasks"],
        summary="Удалить задачу клиента",
        description="Полностью удаляет задачу. Действие необратимо.",
        request=DeleteClientTaskRequestSerializer,
        responses={200: WorkspaceClientMutationPatchSerializer},
    )
    def post(self, request):
        serializer = DeleteClientTaskRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.enforce_workspace_action("task.delete", serializer.validated_data)
        return Response(delete_client_task_from_payload(serializer.validated_data))
