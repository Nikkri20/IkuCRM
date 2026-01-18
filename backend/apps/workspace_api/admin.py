from django.contrib import admin

from .models import (
    ActivityLogEntry,
    Client,
    ClientDocument,
    ClientTask,
    ClientProfile,
    Lawyer,
    Region,
    RegionCourt,
    RegionDocument,
)


@admin.register(Region)
class RegionAdmin(admin.ModelAdmin):
    list_display = ("ident", "name")
    search_fields = ("ident", "name")


@admin.register(Lawyer)
class LawyerAdmin(admin.ModelAdmin):
    list_display = ("id", "full_name", "email", "is_regional")
    list_filter = ("is_regional",)
    search_fields = ("id", "full_name", "email")
    filter_horizontal = ("regions", "subordinates")


class ClientProfileInline(admin.StackedInline):
    model = ClientProfile
    extra = 0


class ClientDocumentInline(admin.TabularInline):
    model = ClientDocument
    extra = 0


class ClientTaskInline(admin.TabularInline):
    model = ClientTask
    extra = 0


@admin.register(Client)
class ClientAdmin(admin.ModelAdmin):
    list_display = ("id", "full_name", "email", "region", "status_key", "created_at")
    list_filter = ("status_key", "region")
    search_fields = ("id", "full_name", "email", "phone")
    inlines = (ClientProfileInline, ClientDocumentInline, ClientTaskInline)


@admin.register(RegionCourt)
class RegionCourtAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "region", "tone")
    list_filter = ("region", "tone")
    search_fields = ("id", "name", "address")


@admin.register(RegionDocument)
class RegionDocumentAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "region", "category", "updated_at")
    list_filter = ("region", "category")
    search_fields = ("id", "name")


@admin.register(ActivityLogEntry)
class ActivityLogEntryAdmin(admin.ModelAdmin):
    list_display = ("id", "kind", "summary", "actor_name", "created_at")
    list_filter = ("kind", "actor_role")
    search_fields = ("id", "summary", "details", "actor_name", "target_client_id", "target_lawyer_id")


@admin.register(ClientTask)
class ClientTaskAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "client", "due_date", "updated_at")
    list_filter = ("due_date",)
    search_fields = ("id", "title", "description", "client__full_name")
