from django.core.management.base import BaseCommand

from apps.workspace_api.seed import seed_demo_workspace


class Command(BaseCommand):
    help = "Seed demo regions, lawyers, clients, courts and documents for local development."

    def add_arguments(self, parser):
        parser.add_argument(
            "--reset",
            action="store_true",
            help="Delete existing workspace data before seeding demo records.",
        )

    def handle(self, *args, **options):
        created_summary = seed_demo_workspace(reset=options["reset"])
        self.stdout.write(self.style.SUCCESS("Demo workspace data is ready."))
        self.stdout.write(
            f"Regions: {created_summary['regions']}, "
            f"Lawyers: {created_summary['lawyers']}, "
            f"Clients: {created_summary['clients']}"
        )
