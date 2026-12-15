from django.db import migrations, models


def clear_clerk_usernames(apps, schema_editor):
    """Clerk-linked usernames previously stored the account's full name.

    Clear them so public pages show Anonymous until the user signs in again
    and clerk_auth syncs the real Clerk username.
    """
    User = apps.get_model("api", "User")
    User.objects.filter(clerk_user_id__isnull=False).update(username=None)


class Migration(migrations.Migration):
    dependencies = [
        ("api", "0005_cleanup_orphans_and_fk"),
    ]

    operations = [
        migrations.AlterField(
            model_name="user",
            name="username",
            field=models.CharField(blank=True, max_length=255, null=True, unique=True),
        ),
        migrations.RunPython(clear_clerk_usernames, migrations.RunPython.noop),
    ]
