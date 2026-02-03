from django.db import migrations, models

import apps.workspace_api.models


class Migration(migrations.Migration):

    dependencies = [
        ("workspace_api", "0007_workspaceaccount"),
    ]

    operations = [
        migrations.AddField(
            model_name="clientdocument",
            name="file",
            field=models.FileField(blank=True, upload_to=apps.workspace_api.models.client_document_upload_to),
        ),
        migrations.AddField(
            model_name="regiondocument",
            name="file",
            field=models.FileField(blank=True, upload_to=apps.workspace_api.models.region_document_upload_to),
        ),
    ]
