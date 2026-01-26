from django.db import migrations


def encrypt_existing_sensitive_data(apps, schema_editor):
    Lawyer = apps.get_model("workspace_api", "Lawyer")
    Client = apps.get_model("workspace_api", "Client")
    ClientProfile = apps.get_model("workspace_api", "ClientProfile")
    RegionCourt = apps.get_model("workspace_api", "RegionCourt")
    ClientTask = apps.get_model("workspace_api", "ClientTask")
    ActivityLogEntry = apps.get_model("workspace_api", "ActivityLogEntry")

    for lawyer in Lawyer.objects.all():
        lawyer.save(update_fields=["full_name"])

    for client in Client.objects.all():
        client.save(update_fields=["full_name", "phone", "email", "city"])

    for profile in ClientProfile.objects.all():
        profile.save(update_fields=["telegram", "vk"])

    for court in RegionCourt.objects.all():
        court.save(update_fields=["address", "note"])

    for task in ClientTask.objects.all():
        task.save(update_fields=["title", "description"])

    for entry in ActivityLogEntry.objects.all():
        entry.save(update_fields=["summary", "details", "actor_name", "actor_role"])


class Migration(migrations.Migration):

    dependencies = [
        ("workspace_api", "0004_encrypt_sensitive_fields"),
    ]

    operations = [
        migrations.RunPython(encrypt_existing_sensitive_data, migrations.RunPython.noop),
    ]
