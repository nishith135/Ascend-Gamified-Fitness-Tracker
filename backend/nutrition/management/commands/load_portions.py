from django.core.management.base import BaseCommand
from django.db import connection


class Command(BaseCommand):
    help = "Repeatable, idempotent load of household portions from staging_food_portion into nutrition_foodportion"

    def handle(self, *args, **options):
        with connection.cursor() as cursor:
            # 1. Source row count (where grams > 0)
            cursor.execute("""
                SELECT count(DISTINCT (sfp.fdc_id, TRIM(CONCAT_WS(' ', NULLIF(sfp.amount::text, ''), NULLIF(sfp.modifier, ''), NULLIF(sfp.portion_description, '')))))
                FROM staging_food_portion sfp
                JOIN nutrition_fooditem fi ON fi.source = 'usda_sr_legacy' AND fi.source_id = sfp.fdc_id::text
                WHERE sfp.gram_weight > 0
                  AND TRIM(CONCAT_WS(' ', NULLIF(sfp.amount::text, ''), NULLIF(sfp.modifier, ''), NULLIF(sfp.portion_description, ''))) != '';
            """)
            source_count = cursor.fetchone()[0]

            self.stdout.write(f"Valid distinct staging portions count: {source_count}")

            # 2. Idempotent upsert
            cursor.execute("""
                INSERT INTO nutrition_foodportion (food_id, description, gram_weight, sort_order)
                SELECT DISTINCT ON (fi.id, portion_desc)
                    fi.id AS food_id,
                    portion_desc AS description,
                    sfp.gram_weight::float AS gram_weight,
                    COALESCE(sfp.seq_num::int, 0) AS sort_order
                FROM staging_food_portion sfp
                JOIN nutrition_fooditem fi ON fi.source = 'usda_sr_legacy' AND fi.source_id = sfp.fdc_id::text
                CROSS JOIN LATERAL (
                    SELECT TRIM(CONCAT_WS(' ', NULLIF(sfp.amount::text, ''), NULLIF(sfp.modifier, ''), NULLIF(sfp.portion_description, ''))) AS portion_desc
                ) p
                WHERE sfp.gram_weight > 0
                  AND portion_desc != ''
                ORDER BY fi.id, portion_desc, sfp.seq_num
                ON CONFLICT (food_id, description) DO UPDATE
                SET gram_weight = EXCLUDED.gram_weight,
                    sort_order = EXCLUDED.sort_order;
            """)

            # 3. Target count
            cursor.execute("""
                SELECT count(*)
                FROM nutrition_foodportion fp
                JOIN nutrition_fooditem fi ON fp.food_id = fi.id
                WHERE fi.source = 'usda_sr_legacy';
            """)
            target_count = cursor.fetchone()[0]

        self.stdout.write(f"Reconciled FoodPortion count (usda_sr_legacy): {target_count}")
        if source_count == target_count:
            self.stdout.write(self.style.SUCCESS(f"Reconciliation PASSED: {source_count} == {target_count}"))
        else:
            self.stdout.write(self.style.WARNING(f"Reconciliation COUNT: Source={source_count}, Target={target_count}"))

