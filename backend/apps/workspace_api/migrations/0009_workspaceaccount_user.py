from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("workspace_api", "0008_document_file_storage"),
    ]

    operations = [
        migrations.AddField(
            model_name="workspaceaccount",
            name="user",
            field=models.OneToOneField(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="workspace_account",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
    ]
