from rest_framework import serializers

from apps.auth_api.models import UserRoleProfile

from .file_validation import validate_workspace_document_file
from .models import Client


class WorkspaceAccountSerializer(serializers.Serializer):
    name = serializers.CharField()
    role = serializers.CharField()
    email = serializers.EmailField()
    avatarUrl = serializers.CharField(allow_blank=True)
    assignedRegionIdent = serializers.CharField(allow_blank=True)
    assignedRegionName = serializers.CharField(allow_blank=True)


class WorkspaceTabContentSerializer(serializers.Serializer):
    title = serializers.CharField()
    text = serializers.CharField()


class WorkspaceShellSerializer(serializers.Serializer):
    clients = WorkspaceTabContentSerializer()
    lawyers = WorkspaceTabContentSerializer()


class ClientStatusSerializer(serializers.Serializer):
    label = serializers.CharField()
    tone = serializers.CharField()


class LawyerBootstrapSerializer(serializers.Serializer):
    id = serializers.CharField()
    fullName = serializers.CharField()
    email = serializers.EmailField()
    avatarUrl = serializers.CharField(allow_blank=True)
    isRegional = serializers.BooleanField()
    regionIdents = serializers.ListField(child=serializers.CharField())
    subordinateIds = serializers.ListField(child=serializers.CharField())


class IssuedLawyerAccountSerializer(serializers.Serializer):
    lawyerId = serializers.CharField()
    email = serializers.EmailField()
    role = serializers.ChoiceField(
        choices=[
            UserRoleProfile.ROLE_REGIONAL_LAWYER,
            UserRoleProfile.ROLE_LAWYER,
        ]
    )
    created = serializers.BooleanField()
    delivery = serializers.DictField(child=serializers.JSONField())


class ClientBootstrapSerializer(serializers.Serializer):
    id = serializers.CharField()
    fullName = serializers.CharField()
    phone = serializers.CharField(allow_blank=True)
    email = serializers.CharField(allow_blank=True)
    regionName = serializers.CharField(allow_blank=True)
    regionIdent = serializers.CharField(allow_blank=True)
    city = serializers.CharField(allow_blank=True)
    createdAt = serializers.CharField()
    statusKey = serializers.CharField()


class RegionCourtSerializer(serializers.Serializer):
    id = serializers.CharField()
    name = serializers.CharField()
    address = serializers.CharField()
    tone = serializers.CharField()
    note = serializers.CharField()
    sourceUrl = serializers.CharField()
    isPendingCreate = serializers.BooleanField(required=False, default=False)


class RegionCourtBucketSerializer(serializers.Serializer):
    regionName = serializers.CharField()
    courts = RegionCourtSerializer(many=True)


class RegionDocumentSerializer(serializers.Serializer):
    id = serializers.CharField()
    name = serializers.CharField()
    category = serializers.CharField()
    updatedAt = serializers.CharField()
    sizeLabel = serializers.CharField(required=False, allow_blank=True)
    sourceUrl = serializers.CharField(required=False, allow_blank=True)


class RegionDocumentBucketSerializer(serializers.Serializer):
    regionName = serializers.CharField()
    documents = RegionDocumentSerializer(many=True)


class ClientProfileSerializer(serializers.Serializer):
    avatarUrl = serializers.CharField(allow_blank=True)
    lawyerId = serializers.CharField(allow_blank=True)
    telegram = serializers.CharField(allow_blank=True)
    vk = serializers.CharField(allow_blank=True)


class ClientDocumentBucketSerializer(serializers.Serializer):
    documents = RegionDocumentSerializer(many=True)


class TaskAttachmentSerializer(serializers.Serializer):
    id = serializers.CharField()
    name = serializers.CharField()
    category = serializers.CharField(allow_blank=True)
    updatedAt = serializers.CharField()
    sizeLabel = serializers.CharField(required=False, allow_blank=True)
    sourceUrl = serializers.CharField(required=False, allow_blank=True)


class ClientTaskSerializer(serializers.Serializer):
    id = serializers.CharField()
    clientId = serializers.CharField()
    title = serializers.CharField()
    description = serializers.CharField(allow_blank=True)
    dueDate = serializers.CharField()
    createdAt = serializers.CharField()
    updatedAt = serializers.CharField()
    isCompleted = serializers.BooleanField()
    completedAt = serializers.CharField(allow_blank=True)
    attachments = TaskAttachmentSerializer(many=True)


class ActivityLogEntrySerializer(serializers.Serializer):
    id = serializers.CharField()
    kind = serializers.CharField()
    summary = serializers.CharField()
    details = serializers.CharField(allow_blank=True)
    actorName = serializers.CharField(allow_blank=True)
    actorRole = serializers.CharField(allow_blank=True)
    targetLawyerId = serializers.CharField(allow_blank=True)
    targetClientId = serializers.CharField(allow_blank=True)
    relatedLawyerIds = serializers.ListField(child=serializers.CharField())
    createdAt = serializers.CharField()


class WorkspaceBootstrapSerializer(serializers.Serializer):
    account = WorkspaceAccountSerializer()
    capabilities = serializers.DictField(child=serializers.JSONField())
    workspace = WorkspaceShellSerializer()
    clientStatuses = serializers.DictField(child=ClientStatusSerializer())
    lawyers = LawyerBootstrapSerializer(many=True)
    clients = ClientBootstrapSerializer(many=True)
    regionCourtDirectory = serializers.DictField(child=RegionCourtBucketSerializer())
    regionDocumentDirectory = serializers.DictField(child=RegionDocumentBucketSerializer())
    clientProfileDirectory = serializers.DictField(child=ClientProfileSerializer())
    clientDocumentDirectory = serializers.DictField(child=ClientDocumentBucketSerializer())
    tasks = ClientTaskSerializer(many=True)
    activityLog = ActivityLogEntrySerializer(many=True)


class WorkspaceShellBootstrapSerializer(serializers.Serializer):
    account = WorkspaceAccountSerializer()
    capabilities = serializers.DictField(child=serializers.JSONField())
    workspace = WorkspaceShellSerializer()
    clientStatuses = serializers.DictField(child=ClientStatusSerializer())


class WorkspaceClientsListSerializer(serializers.Serializer):
    items = ClientBootstrapSerializer(many=True)
    total = serializers.IntegerField()
    limit = serializers.IntegerField()
    offset = serializers.IntegerField()


class WorkspaceLawyersListSerializer(serializers.Serializer):
    items = LawyerBootstrapSerializer(many=True)
    total = serializers.IntegerField()
    limit = serializers.IntegerField()
    offset = serializers.IntegerField()


class WorkspaceTasksRangeSerializer(serializers.Serializer):
    items = ClientTaskSerializer(many=True)
    dateFrom = serializers.CharField(allow_blank=True)
    dateTo = serializers.CharField(allow_blank=True)
    total = serializers.IntegerField()
    limit = serializers.IntegerField()
    offset = serializers.IntegerField()


class WorkspaceActivityListSerializer(serializers.Serializer):
    items = ActivityLogEntrySerializer(many=True)
    total = serializers.IntegerField()
    limit = serializers.IntegerField()
    offset = serializers.IntegerField()


class WorkspaceClientProfilesDirectorySerializer(serializers.Serializer):
    clientProfileDirectory = serializers.DictField(child=ClientProfileSerializer())


class WorkspaceClientDocumentsDirectorySerializer(serializers.Serializer):
    clientDocumentDirectory = serializers.DictField(child=ClientDocumentBucketSerializer())


class WorkspaceRegionCourtsDirectorySerializer(serializers.Serializer):
    regionCourtDirectory = serializers.DictField(child=RegionCourtBucketSerializer())


class WorkspaceRegionDocumentsDirectorySerializer(serializers.Serializer):
    regionDocumentDirectory = serializers.DictField(child=RegionDocumentBucketSerializer())


class WorkspaceClientMutationPatchSerializer(serializers.Serializer):
    account = WorkspaceAccountSerializer(required=False)
    lawyers = LawyerBootstrapSerializer(many=True, required=False)
    regionCourtDirectory = serializers.DictField(child=RegionCourtBucketSerializer(), required=False)
    regionDocumentDirectory = serializers.DictField(child=RegionDocumentBucketSerializer(), required=False)
    clients = ClientBootstrapSerializer(many=True, required=False)
    clientProfileDirectory = serializers.DictField(child=ClientProfileSerializer(), required=False)
    clientDocumentDirectory = serializers.DictField(child=ClientDocumentBucketSerializer(), required=False)
    tasks = ClientTaskSerializer(many=True, required=False)
    activityLog = ActivityLogEntrySerializer(many=True, required=False)
    uploadedRegionDocuments = serializers.DictField(
        child=serializers.ListField(child=serializers.DictField()),
        required=False,
    )
    uploadedClientDocuments = serializers.DictField(
        child=serializers.ListField(child=serializers.DictField()),
        required=False,
    )
    createdClientId = serializers.CharField(required=False, allow_blank=True)
    createdTaskId = serializers.CharField(required=False, allow_blank=True)
    createdLawyerId = serializers.CharField(required=False, allow_blank=True)
    createdCourtId = serializers.CharField(required=False, allow_blank=True)
    removedPendingCourt = serializers.BooleanField(required=False)
    isLawyersBoardOrderDirty = serializers.BooleanField(required=False)
    issuedAccount = IssuedLawyerAccountSerializer(required=False)


class CreateClientDraftSerializer(serializers.Serializer):
    fullName = serializers.CharField(required=True, allow_blank=False)
    phone = serializers.CharField(required=False, allow_blank=True)
    email = serializers.CharField(required=False, allow_blank=True)
    city = serializers.CharField(required=False, allow_blank=True)
    telegram = serializers.CharField(required=False, allow_blank=True)
    vk = serializers.CharField(required=False, allow_blank=True)
    statusKey = serializers.ChoiceField(
        choices=[status_key for status_key, _ in Client.STATUS_CHOICES],
        required=False,
        default=Client.STATUS_NEW_DEAL,
    )
    lawyerId = serializers.CharField(required=False, allow_blank=True)
    regionIdent = serializers.CharField(required=False, allow_blank=True)
    regionName = serializers.CharField(required=False, allow_blank=True)

    def validate_fullName(self, value):
        if not value.strip():
            raise serializers.ValidationError("Client name is required.")
        return value.strip()


class CreateClientRequestSerializer(serializers.Serializer):
    draft = CreateClientDraftSerializer()
    avatarUrl = serializers.CharField(required=False, allow_blank=True)
    documents = serializers.ListField(
        child=serializers.DictField(),
        required=False,
        default=list,
    )


class UpdateClientProfileDraftSerializer(serializers.Serializer):
    fullName = serializers.CharField(required=False, allow_blank=True)
    phone = serializers.CharField(required=False, allow_blank=True)
    email = serializers.CharField(required=False, allow_blank=True)
    city = serializers.CharField(required=False, allow_blank=True)
    telegram = serializers.CharField(required=False, allow_blank=True)
    vk = serializers.CharField(required=False, allow_blank=True)
    statusKey = serializers.ChoiceField(
        choices=[status_key for status_key, _ in Client.STATUS_CHOICES],
        required=False,
        default=Client.STATUS_NEW_DEAL,
    )


class UpdateClientProfileRequestSerializer(serializers.Serializer):
    clientId = serializers.CharField()
    draft = UpdateClientProfileDraftSerializer()
    avatarUrl = serializers.CharField(required=False, allow_blank=True)


class DeleteClientRequestSerializer(serializers.Serializer):
    clientId = serializers.CharField()


class UpdateAccountRequestSerializer(serializers.Serializer):
    avatarUrl = serializers.CharField(required=False, allow_blank=True)


class RemoveClientDocumentRequestSerializer(serializers.Serializer):
    clientId = serializers.CharField()
    documentId = serializers.CharField()
    isUploaded = serializers.BooleanField(required=False, default=False)


class RemoveRegionDocumentRequestSerializer(serializers.Serializer):
    regionIdent = serializers.CharField()
    documentId = serializers.CharField()
    isUploaded = serializers.BooleanField(required=False, default=False)


class UploadClientDocumentRequestSerializer(serializers.Serializer):
    clientId = serializers.CharField()
    file = serializers.FileField()
    category = serializers.CharField(required=False, allow_blank=True, default="")
    temporaryDocumentId = serializers.CharField(required=False, allow_blank=True, default="")

    def validate_file(self, value):
        return validate_workspace_document_file(value)


class UploadRegionDocumentRequestSerializer(serializers.Serializer):
    regionIdent = serializers.CharField()
    file = serializers.FileField()
    category = serializers.CharField(required=False, allow_blank=True, default="")
    temporaryDocumentId = serializers.CharField(required=False, allow_blank=True, default="")

    def validate_file(self, value):
        return validate_workspace_document_file(value)


class DiscardPendingNewCourtsRequestSerializer(serializers.Serializer):
    pass


class RemovePendingCourtRequestSerializer(serializers.Serializer):
    courtId = serializers.CharField()


class SaveRegionCourtRequestSerializer(serializers.Serializer):
    regionIdent = serializers.CharField()
    courtId = serializers.CharField()
    name = serializers.CharField(required=False, allow_blank=True)
    address = serializers.CharField(required=False, allow_blank=True, default="")
    note = serializers.CharField(required=False, allow_blank=True, default="")


class DeleteRegionCourtRequestSerializer(serializers.Serializer):
    regionIdent = serializers.CharField()
    courtId = serializers.CharField()


class AddRegionCourtRequestSerializer(serializers.Serializer):
    regionIdent = serializers.CharField()
    regionName = serializers.CharField(required=False, allow_blank=True)
    newRegionLabel = serializers.CharField(required=False, allow_blank=True)
    courtId = serializers.CharField(required=False, allow_blank=True)
    newCourtLabel = serializers.CharField(required=False, allow_blank=True)


class UpdateClientLawyerRequestSerializer(serializers.Serializer):
    clientId = serializers.CharField()
    lawyerId = serializers.CharField(required=False, allow_blank=True)


class CreateLawyerDraftSerializer(serializers.Serializer):
    fullName = serializers.CharField()
    email = serializers.EmailField()
    isRegional = serializers.BooleanField(required=False, default=False)
    regionIdents = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        default=list,
    )


class CreateLawyerRequestSerializer(serializers.Serializer):
    draft = CreateLawyerDraftSerializer()
    avatarUrl = serializers.CharField(required=False, allow_blank=True)
    lawyerId = serializers.CharField(required=False, allow_blank=True)


class IssueLawyerAccountRequestSerializer(serializers.Serializer):
    lawyerId = serializers.CharField()
    role = serializers.ChoiceField(
        choices=[
            UserRoleProfile.ROLE_REGIONAL_LAWYER,
            UserRoleProfile.ROLE_LAWYER,
        ],
        required=False,
        allow_blank=True,
    )


class DeleteLawyerRequestSerializer(serializers.Serializer):
    lawyerId = serializers.CharField()


class UpdateLawyerRegionalStatusRequestSerializer(serializers.Serializer):
    lawyerId = serializers.CharField()
    isRegional = serializers.BooleanField()


class ToggleLawyerRegionRequestSerializer(serializers.Serializer):
    lawyerId = serializers.CharField()
    regionIdent = serializers.CharField()


class AssignSubordinateLawyerRequestSerializer(serializers.Serializer):
    managerLawyerId = serializers.CharField()
    subordinateLawyerId = serializers.CharField()


class RemoveSubordinateLawyerRequestSerializer(serializers.Serializer):
    managerLawyerId = serializers.CharField()
    subordinateLawyerId = serializers.CharField()


class ClientTaskDraftSerializer(serializers.Serializer):
    title = serializers.CharField()
    description = serializers.CharField(required=False, allow_blank=True, default="")
    dueDate = serializers.DateField()
    attachments = TaskAttachmentSerializer(many=True, required=False, default=list)


class CreateClientTaskRequestSerializer(serializers.Serializer):
    clientId = serializers.CharField()
    draft = ClientTaskDraftSerializer()
    taskId = serializers.CharField(required=False, allow_blank=True)


class UpdateClientTaskRequestSerializer(serializers.Serializer):
    taskId = serializers.CharField()
    clientId = serializers.CharField()
    draft = ClientTaskDraftSerializer()


class CompleteClientTaskRequestSerializer(serializers.Serializer):
    taskId = serializers.CharField()


class DeleteClientTaskRequestSerializer(serializers.Serializer):
    taskId = serializers.CharField()
