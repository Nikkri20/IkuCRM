from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("workspace_api", "0009_workspaceaccount_user"),
    ]

    operations = [
        migrations.AddField(
            model_name="clienttask",
            name="completed_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="clienttask",
            name="is_completed",
            field=models.BooleanField(default=False),
        ),
    ]
