from django.db import migrations

import apps.common.fields


class Migration(migrations.Migration):

    dependencies = [
        ("workspace_api", "0003_clienttask_activitylogentry"),
    ]

    operations = [
        migrations.AlterField(
            model_name="activitylogentry",
            name="actor_name",
            field=apps.common.fields.EncryptedTextField(blank=True),
        ),
        migrations.AlterField(
            model_name="activitylogentry",
            name="actor_role",
            field=apps.common.fields.EncryptedTextField(blank=True),
        ),
        migrations.AlterField(
            model_name="activitylogentry",
            name="details",
            field=apps.common.fields.EncryptedTextField(blank=True),
        ),
        migrations.AlterField(
            model_name="activitylogentry",
            name="summary",
            field=apps.common.fields.EncryptedTextField(),
        ),
        migrations.AlterField(
            model_name="client",
            name="city",
            field=apps.common.fields.EncryptedTextField(),
        ),
        migrations.AlterField(
            model_name="client",
            name="email",
            field=apps.common.fields.EncryptedTextField(),
        ),
        migrations.AlterField(
            model_name="client",
            name="full_name",
            field=apps.common.fields.EncryptedTextField(),
        ),
        migrations.AlterField(
            model_name="client",
            name="phone",
            field=apps.common.fields.EncryptedTextField(),
        ),
        migrations.AlterModelOptions(
            name="client",
            options={"ordering": ["-created_at", "id"]},
        ),
        migrations.AlterField(
            model_name="clientprofile",
            name="telegram",
            field=apps.common.fields.EncryptedTextField(blank=True),
        ),
        migrations.AlterField(
            model_name="clientprofile",
            name="vk",
            field=apps.common.fields.EncryptedTextField(blank=True),
        ),
        migrations.AlterField(
            model_name="clienttask",
            name="description",
            field=apps.common.fields.EncryptedTextField(blank=True),
        ),
        migrations.AlterField(
            model_name="clienttask",
            name="title",
            field=apps.common.fields.EncryptedTextField(),
        ),
        migrations.AlterModelOptions(
            name="clienttask",
            options={"ordering": ["due_date", "-updated_at", "id"]},
        ),
        migrations.AlterField(
            model_name="lawyer",
            name="full_name",
            field=apps.common.fields.EncryptedTextField(),
        ),
        migrations.AlterModelOptions(
            name="lawyer",
            options={"ordering": ["email", "id"]},
        ),
        migrations.AlterField(
            model_name="regioncourt",
            name="address",
            field=apps.common.fields.EncryptedTextField(blank=True),
        ),
        migrations.AlterField(
            model_name="regioncourt",
            name="note",
            field=apps.common.fields.EncryptedTextField(blank=True),
        ),
    ]
