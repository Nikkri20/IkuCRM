from dataclasses import dataclass

from django.db.models import Q

from apps.auth_api.models import UserRoleProfile

from .models import (
    ActivityLogEntry,
    Client,
    ClientProfile,
    ClientTask,
    Lawyer,
    Region,
    RegionCourt,
)


@dataclass(frozen=True)
class WorkspaceAccessPolicy:
    user: object
    profile: UserRoleProfile | None

    @classmethod
    def from_user(cls, user):
        profile = getattr(user, "iku_profile", None) if user and user.is_authenticated else None
        return cls(user=user, profile=profile)

    @property
    def role(self):
        return self.profile.role if self.profile else ""

    @property
    def lawyer(self):
        return self.profile.lawyer if self.profile else None

    @property
    def is_chief(self):
        return self.role == UserRoleProfile.ROLE_CHIEF

    @property
    def is_regional_lawyer(self):
        return self.role == UserRoleProfile.ROLE_REGIONAL_LAWYER

    @property
    def is_lawyer(self):
        return self.role == UserRoleProfile.ROLE_LAWYER

    def get_team_lawyer_ids(self):
        if self.is_chief:
            return set(Lawyer.objects.values_list("id", flat=True))

        lawyer = self.lawyer
        if lawyer is None:
            return set()

        if self.is_regional_lawyer:
            subordinate_ids = set(lawyer.subordinates.values_list("id", flat=True))
            return {lawyer.id, *subordinate_ids}

        return {lawyer.id}

    def get_visible_region_idents(self):
        if self.is_chief:
            return set(Region.objects.values_list("ident", flat=True))

        lawyer = self.lawyer
        if lawyer is None:
            return set()

        region_idents = set(lawyer.regions.values_list("ident", flat=True))

        if self.is_lawyer:
            manager_region_idents = Region.objects.filter(
                lawyers__subordinates=lawyer,
            ).values_list("ident", flat=True)
            assigned_client_region_idents = Client.objects.filter(
                profile__lawyer=lawyer,
            ).values_list("region_id", flat=True)
            region_idents.update(filter(None, manager_region_idents))
            region_idents.update(filter(None, assigned_client_region_idents))

        return region_idents

    def visible_regions(self):
        queryset = Region.objects.prefetch_related("courts", "documents").all()
        if self.is_chief:
            return queryset

        return queryset.filter(ident__in=self.get_visible_region_idents())

    def visible_lawyers(self):
        queryset = Lawyer.objects.prefetch_related("regions", "subordinates").all()
        if self.is_chief:
            return queryset

        return queryset.filter(id__in=self.get_team_lawyer_ids())

    def visible_clients(self):
        queryset = (
            Client.objects.select_related("region")
            .prefetch_related("documents")
            .all()
        )
        if self.is_chief:
            return queryset

        if self.is_regional_lawyer:
            return queryset.filter(
                Q(region_id__in=self.get_visible_region_idents())
                | Q(profile__lawyer_id__in=self.get_team_lawyer_ids())
            ).distinct()

        if self.is_lawyer and self.lawyer is not None:
            return queryset.filter(profile__lawyer=self.lawyer)

        return queryset.none()

    def visible_client_profiles(self, clients):
        return ClientProfile.objects.select_related("lawyer").filter(client__in=clients)

    def visible_tasks(self, clients):
        return ClientTask.objects.select_related("client").filter(client__in=clients)

    def visible_activity_log(self, clients):
        queryset = ActivityLogEntry.objects.all()
        if self.is_chief:
            return queryset

        lawyer_ids = self.get_team_lawyer_ids()
        client_ids = {client.id for client in clients}
        if not lawyer_ids and not client_ids:
            return queryset.none()

        client_filter = Q(target_client_id__in=client_ids) if client_ids else Q(pk__in=[])
        lawyer_filter = Q(target_lawyer_id__in=lawyer_ids)

        matching_ids = []
        for entry in queryset.filter(client_filter | lawyer_filter):
            related_lawyer_ids = set(entry.related_lawyer_ids or [])
            if (
                entry.target_client_id in client_ids
                or entry.target_lawyer_id in lawyer_ids
                or related_lawyer_ids.intersection(lawyer_ids)
            ):
                matching_ids.append(entry.id)

        return queryset.filter(id__in=matching_ids)

    def can_access_client_id(self, client_id):
        if not client_id:
            return False

        return self.visible_clients().filter(pk=client_id).exists()

    def can_access_region_ident(self, region_ident):
        if not region_ident:
            return False

        return str(region_ident) in self.get_visible_region_idents()

    def can_access_lawyer_id(self, lawyer_id):
        if not lawyer_id:
            return True

        return str(lawyer_id) in self.get_team_lawyer_ids()

    def can_access_task_id(self, task_id):
        task = ClientTask.objects.select_related("client").filter(pk=task_id).first()
        if task is None:
            return False

        return self.can_access_client_id(task.client_id)

    def can_manage_client_payload(self, payload):
        if self.is_chief:
            return True

        if not self.is_regional_lawyer:
            return False

        client_id = payload.get("clientId")
        if client_id and not self.can_access_client_id(client_id):
            return False

        draft = payload.get("draft") or {}
        region_ident = draft.get("regionIdent") or payload.get("regionIdent")
        if region_ident:
            return self.can_access_region_ident(region_ident)

        return bool(client_id)

    def can_manage_client_lawyer_payload(self, payload):
        if not self.can_manage_client_payload(payload):
            return False

        return self.can_access_lawyer_id(payload.get("lawyerId"))

    def can_manage_region_payload(self, payload):
        if self.is_chief:
            return True

        if not self.is_regional_lawyer:
            return False

        region_ident = payload.get("regionIdent")
        if not region_ident and payload.get("courtId"):
            court = RegionCourt.objects.select_related("region").filter(pk=payload["courtId"]).first()
            region_ident = court.region_id if court else ""

        return self.can_access_region_ident(region_ident)

    def can_manage_task_payload(self, payload):
        if self.is_chief:
            return True

        if not self.is_regional_lawyer:
            return False

        client_id = payload.get("clientId")
        task_id = payload.get("taskId")
        if task_id and not self.can_access_task_id(task_id):
            return False

        return self.can_access_client_id(client_id)

    def can_complete_task_payload(self, payload):
        task_id = payload.get("taskId")
        if not task_id:
            return False

        return self.can_access_task_id(task_id)

    def can_perform(self, action, payload=None):
        payload = payload or {}

        if self.is_chief:
            return True

        action_checks = {
            "account.update": lambda: bool(self.profile),
            "client.create": lambda: self.can_manage_client_payload(payload),
            "client.update": lambda: self.can_manage_client_payload(payload),
            "client.delete": lambda: self.can_manage_client_payload(payload),
            "client.lawyer.update": lambda: self.can_manage_client_lawyer_payload(payload),
            "client.document.upload": lambda: self.can_manage_client_payload(payload),
            "client.document.delete": lambda: self.can_manage_client_payload(payload),
            "region.document.upload": lambda: self.can_manage_region_payload(payload),
            "region.document.delete": lambda: self.can_manage_region_payload(payload),
            "court.create": lambda: self.can_manage_region_payload(payload),
            "court.update": lambda: self.can_manage_region_payload(payload),
            "court.delete": lambda: self.can_manage_region_payload(payload),
            "court.pending.delete": lambda: self.can_manage_region_payload(payload),
            "court.pending.discard": lambda: False,
            "lawyer.create": lambda: False,
            "lawyer.account.issue": lambda: False,
            "lawyer.delete": lambda: False,
            "lawyer.regional_status": lambda: False,
            "lawyer.region.toggle": lambda: False,
            "lawyer.subordinate.assign": lambda: False,
            "lawyer.subordinate.remove": lambda: False,
            "task.create": lambda: self.can_manage_task_payload(payload),
            "task.update": lambda: self.can_manage_task_payload(payload),
            "task.complete": lambda: self.can_complete_task_payload(payload),
            "task.delete": lambda: self.can_manage_task_payload(payload),
        }

        check = action_checks.get(action)
        return bool(check and check())

    def capabilities(self):
        base = {
            "role": self.role,
            "canManageClients": False,
            "canManageLawyers": False,
            "canViewLawyersTab": False,
            "canManageRegionDirectories": False,
            "canCreateTasks": False,
            "canEditTasks": False,
            "canCompleteTasks": False,
            "canViewAllActivityLog": False,
            "canSwitchRegions": False,
        }

        if self.is_chief:
            return {
                **base,
                "canManageClients": True,
                "canManageLawyers": True,
                "canViewLawyersTab": True,
                "canManageRegionDirectories": True,
                "canCreateTasks": True,
                "canEditTasks": True,
                "canCompleteTasks": True,
                "canViewAllActivityLog": True,
                "canSwitchRegions": True,
            }

        if self.is_regional_lawyer:
            return {
                **base,
                "canManageClients": True,
                "canViewLawyersTab": True,
                "canManageRegionDirectories": True,
                "canCreateTasks": True,
                "canEditTasks": True,
                "canCompleteTasks": True,
                "canSwitchRegions": True,
            }

        if self.is_lawyer:
            return {
                **base,
                "canCreateTasks": True,
                "canCompleteTasks": True,
            }

        return base
