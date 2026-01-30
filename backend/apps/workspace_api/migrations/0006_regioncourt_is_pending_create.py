from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("workspace_api", "0005_encrypt_existing_sensitive_data"),
    ]

    operations = [
        migrations.AddField(
            model_name="regioncourt",
            name="is_pending_create",
            field=models.BooleanField(default=False),
        ),
    ]
