from django.core.management.base import BaseCommand
from nutrition.models import Nutrient, NutrientTarget

CITATION = "ICMR - National Institute of Nutrition (NIN) Recommended Dietary Allowances and Estimated Average Requirements for Indians (2020)"

# (nutrient_key, sex, age_min, age_max, amount, note)
TARGETS = [
    # Core 10 Micronutrients
    ("iron_mg", "male", 18, 120, 19.0, "ICMR-NIN 2020 adult male RDA"),
    ("iron_mg", "female", 18, 120, 29.0, "ICMR-NIN 2020 adult female RDA (menstruating)"),
    ("calcium_mg", "any", 18, 120, 1000.0, "ICMR-NIN 2020 adult RDA"),
    ("magnesium_mg", "male", 18, 120, 385.0, "ICMR-NIN 2020 adult male RDA"),
    ("magnesium_mg", "female", 18, 120, 325.0, "ICMR-NIN 2020 adult female RDA"),
    ("potassium_mg", "any", 18, 120, 3500.0, "ICMR-NIN 2020 adequate intake"),
    ("zinc_mg", "male", 18, 120, 17.0, "ICMR-NIN 2020 adult male RDA"),
    ("zinc_mg", "female", 18, 120, 13.2, "ICMR-NIN 2020 adult female RDA"),
    ("vitamin_d_ug", "any", 18, 120, 15.0, "ICMR-NIN 2020 adult RDA (600 IU)"),
    ("vitamin_b12_ug", "any", 18, 120, 2.2, "ICMR-NIN 2020 adult RDA"),
    ("folate_dfe_ug", "any", 18, 120, 300.0, "ICMR-NIN 2020 adult RDA"),
    ("vitamin_c_mg", "male", 18, 120, 80.0, "ICMR-NIN 2020 adult male RDA"),
    ("vitamin_c_mg", "female", 18, 120, 65.0, "ICMR-NIN 2020 adult female RDA"),
    ("vitamin_a_rae_ug", "male", 18, 120, 1000.0, "ICMR-NIN 2020 adult male RDA"),
    ("vitamin_a_rae_ug", "female", 18, 120, 840.0, "ICMR-NIN 2020 adult female RDA"),
    ("fiber_g", "any", 18, 120, 30.0, "ICMR-NIN 2020 daily adequate intake"),

    # Limit Nutrients (Caps)
    ("sodium_mg", "any", 18, 120, 2000.0, "WHO / ICMR-NIN recommended upper intake cap"),
    ("sugars_g", "any", 18, 120, 25.0, "WHO / ICMR-NIN recommended added sugars cap (5% of energy)"),
    ("saturated_fat_g", "any", 18, 120, 20.0, "WHO / ICMR-NIN recommended saturated fat cap"),
]


class Command(BaseCommand):
    help = "Seed adult reference nutrient targets cited from ICMR-NIN RDA 2020"

    def handle(self, *args, **options):
        created_count = 0
        updated_count = 0

        for key, sex, age_min, age_max, amount, note in TARGETS:
            try:
                nutrient = Nutrient.objects.get(key=key)
            except Nutrient.DoesNotExist:
                self.stderr.write(self.style.WARNING(f"Nutrient key '{key}' not found, skipping."))
                continue

            target, created = NutrientTarget.objects.update_or_create(
                nutrient=nutrient,
                sex=sex,
                age_min=age_min,
                age_max=age_max,
                defaults={
                    "amount": amount,
                    "source": CITATION,
                    "note": note,
                },
            )
            if created:
                created_count += 1
            else:
                updated_count += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Nutrient targets: {created_count} created, {updated_count} updated ({len(TARGETS)} in list)"
            )
        )

