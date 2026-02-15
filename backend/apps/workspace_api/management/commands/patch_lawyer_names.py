from django.core.management.base import BaseCommand

from apps.workspace_api.models import Lawyer


PATRONYMIC_MAP = {
    "Иван Иванов": "Иванов Иван Сергеевич",
    "Ivan Ivanov": "Иванов Иван Сергеевич",
    "Мария Петрова": "Петрова Мария Дмитриевна",
    "Maria Petrova": "Петрова Мария Дмитриевна",
    "Ольга Смирнова": "Смирнова Ольга Николаевна",
    "Алексей Сидоров": "Сидоров Алексей Евгеньевич",
    "Елена Волкова": "Волкова Елена Андреевна",
    "Дмитрий Кузнецов": "Кузнецов Дмитрий Александрович",
    "Наталья Соколова": "Соколова Наталья Викторовна",
    "Андрей Морозов": "Морозов Андрей Олегович",
    "Светлана Попова": "Попова Светлана Игоревна",
}


class Command(BaseCommand):
    help = "Список текущих имён юристов и обновление по маппингу."

    def add_arguments(self, parser):
        parser.add_argument(
            "--apply",
            action="store_true",
            help="Применить изменения. Без флага — только показать текущие имена.",
        )

    def handle(self, *args, **options):
        lawyers = Lawyer.objects.all().order_by("id")

        if not lawyers.exists():
            self.stdout.write("Юристов в БД нет.")
            return

        self.stdout.write(f"\nЮристов в БД: {lawyers.count()}\n")
        self.stdout.write("-" * 50)

        updated = 0
        skipped = 0

        for lawyer in lawyers:
            current = lawyer.full_name or ""
            new_name = PATRONYMIC_MAP.get(current)

            if new_name:
                status = f"  ->  {new_name}"
                if options["apply"]:
                    lawyer.full_name = new_name
                    lawyer.save(update_fields=["full_name"])
                    updated += 1
            else:
                status = "  (нет в маппинге, пропущено)"
                skipped += 1

            self.stdout.write(f"{current}{status}")

        self.stdout.write("-" * 50)

        if options["apply"]:
            self.stdout.write(
                self.style.SUCCESS(f"Обновлено: {updated}, пропущено: {skipped}")
            )
        else:
            self.stdout.write(
                self.style.WARNING(
                    "Это был dry-run. Запусти с флагом --apply чтобы применить."
                )
            )
