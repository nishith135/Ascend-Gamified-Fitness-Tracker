import django.contrib.postgres.indexes
from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('nutrition', '0006_enable_trigram_extension'),
    ]

    operations = [
        migrations.AddIndex(
            model_name='fooditem',
            index=django.contrib.postgres.indexes.GinIndex(
                fields=['name'],
                name='fooditem_name_trgm_gin',
                opclasses=['gin_trgm_ops'],
            ),
        ),
    ]

