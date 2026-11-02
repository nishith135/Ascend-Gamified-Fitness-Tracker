from django.core.management.base import BaseCommand
from django.db import connection


class Command(BaseCommand):
    help = "Repeatable, idempotent load of foods from staging tables into nutrition_fooditem with count reconciliation"

    def handle(self, *args, **options):
        with connection.cursor() as cursor:
            # 1. Source row count
            cursor.execute("SELECT count(*) FROM staging_food;")
            source_count = cursor.fetchone()[0]

            self.stdout.write(f"Staging source foods count: {source_count}")

            # 2. Idempotent upsert of base foods
            cursor.execute("""
                INSERT INTO nutrition_fooditem (
                    source, source_id, name, brand, barcode, data_quality, owner_id
                )
                SELECT 
                    'usda_sr_legacy' AS source,
                    sf.fdc_id::text AS source_id,
                    sf.description AS name,
                    '' AS brand,
                    '' AS barcode,
                    'reference' AS data_quality,
                    NULL AS owner_id
                FROM staging_food sf
                ON CONFLICT (source, source_id) DO UPDATE
                SET name = EXCLUDED.name,
                    data_quality = EXCLUDED.data_quality;
            """)

            # 3. Update nutrient columns from staging_food_nutrient mapped through nutrition_nutrient
            cursor.execute("""
                SELECT key, usda_nutrient_id 
                FROM nutrition_nutrient 
                WHERE usda_nutrient_id IS NOT NULL;
            """)
            nutrients = cursor.fetchall()

            for key, usda_id in nutrients:
                cursor.execute(f"""
                    UPDATE nutrition_fooditem fi
                    SET {key} = sfn.amount
                    FROM staging_food_nutrient sfn
                    WHERE fi.source = 'usda_sr_legacy'
                      AND fi.source_id = sfn.fdc_id::text
                      AND sfn.nutrient_id = %s;
                """, [usda_id])

            # 4. Reconciliation
            cursor.execute("""
                SELECT count(*) 
                FROM nutrition_fooditem 
                WHERE source = 'usda_sr_legacy';
            """)
            target_count = cursor.fetchone()[0]

        self.stdout.write(f"Reconciled FoodItem count (usda_sr_legacy): {target_count}")
        if source_count == target_count:
            self.stdout.write(self.style.SUCCESS(f"Reconciliation PASSED: {source_count} == {target_count}"))
        else:
            self.stdout.write(self.style.WARNING(f"Reconciliation MISMATCH: Source={source_count}, Target={target_count}"))

