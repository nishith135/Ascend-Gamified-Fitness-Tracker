from django.contrib.postgres.operations import TrigramExtension
from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('nutrition', '0005_foodlogentry_foodportion_foodsearchmiss_and_more'),
    ]

    operations = [
        TrigramExtension(),
    ]

