from django.db import migrations

# Legacy databases were created before the Django models, so the foreign keys
# declared on the models never reached the actual MariaDB schema.  These names
# are applied only to MySQL/MariaDB; SQLite test databases get their constraints
# from the Django migration state itself.
CONSTRAINTS = [
    ("cards", "folder_id", "folders", "id", "fk_cards_folder"),
    ("folder_likes", "folder_id", "folders", "id", "fk_folder_likes_folder"),
    ("folder_favorites", "folder_id", "folders", "id", "fk_folder_favorites_folder"),
]


def cleanup_orphans(apps, schema_editor):
    with schema_editor.connection.cursor() as c:
        c.execute(
            "DELETE FROM folder_likes WHERE folder_id IS NULL "
            "OR folder_id NOT IN (SELECT id FROM folders)"
        )
        c.execute(
            "DELETE FROM folder_favorites WHERE folder_id IS NULL "
            "OR folder_id NOT IN (SELECT id FROM folders)"
        )
        c.execute(
            "DELETE FROM cards WHERE folder_id IS NULL "
            "OR folder_id NOT IN (SELECT id FROM folders)"
        )
        # Repair the denormalized like counter for existing folders.
        c.execute(
            """UPDATE folders
               SET likes = (
                   SELECT COUNT(*) FROM folder_likes fl
                   WHERE fl.folder_id = folders.id
               )"""
        )


def add_fk_constraints(apps, schema_editor):
    connection = schema_editor.connection
    if connection.vendor != "mysql":
        return

    with connection.cursor() as c:
        for table, column, ref_table, ref_column, name in CONSTRAINTS:
            # Check whether *any* foreign key already covers this column (a
            # database created by Django already has one under a generated name).
            c.execute(
                """SELECT COUNT(*) FROM information_schema.KEY_COLUMN_USAGE
                   WHERE TABLE_SCHEMA = DATABASE()
                     AND TABLE_NAME = %s
                     AND COLUMN_NAME = %s
                     AND REFERENCED_TABLE_NAME IS NOT NULL""",
                (table, column),
            )
            if c.fetchone()[0] == 0:
                c.execute(
                    f"ALTER TABLE `{table}` "
                    f"ADD CONSTRAINT `{name}` FOREIGN KEY (`{column}`) "
                    f"REFERENCES `{ref_table}` (`{ref_column}`) "
                    "ON DELETE CASCADE"
                )


def remove_fk_constraints(apps, schema_editor):
    connection = schema_editor.connection
    if connection.vendor != "mysql":
        return

    with connection.cursor() as c:
        for table, _column, _ref_table, _ref_column, name in CONSTRAINTS:
            c.execute(
                """SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
                   WHERE CONSTRAINT_SCHEMA = DATABASE()
                     AND TABLE_NAME = %s
                     AND CONSTRAINT_NAME = %s""",
                (table, name),
            )
            if c.fetchone()[0] > 0:
                c.execute(f"ALTER TABLE `{table}` DROP FOREIGN KEY `{name}`")


class Migration(migrations.Migration):
    dependencies = [
        ("api", "0004_clerk_user_id_and_cleanup"),
    ]

    operations = [
        migrations.RunPython(cleanup_orphans, migrations.RunPython.noop),
        migrations.RunPython(add_fk_constraints, remove_fk_constraints),
    ]
