from django.db import migrations, models
import django.db.models.deletion

import apps.common.fields


class Migration(migrations.Migration):
    dependencies = [
        ("workspace_api", "0006_regioncourt_is_pending_create"),
    ]

    operations = [
        migrations.CreateModel(
            name="WorkspaceAccount",
            fields=[
                ("id", models.CharField(max_length=32, primary_key=True, serialize=False)),
                ("name", apps.common.fields.EncryptedTextField()),
                ("role", apps.common.fields.EncryptedTextField()),
                ("email", apps.common.fields.EncryptedTextField()),
                ("avatar_url", models.TextField(blank=True)),
                (
                    "assigned_region",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="workspace_accounts",
                        to="workspace_api.region",
                    ),
                ),
            ],
        ),
    ]
