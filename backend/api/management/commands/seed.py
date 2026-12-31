from datetime import timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone
from api.models import Category, Event

# title, category, venue, price, seats
EVENTS = [
    ("Pune Python Meetup", "Technology", "Kothrud, Pune", 199, 50),
    ("Marathi Natya Sandhya", "Theatre", "Balgandharva, Pune", 350, 100),
    ("Indie Music Night", "Music", "Koregaon Park, Pune", 499, 80),
    ("AI and Data Science Summit", "Technology", "Hinjewadi, Pune", 799, 200),
    ("Django Developers Workshop", "Workshop", "Baner, Pune", 599, 40),
    ("Stand-up Comedy Evening", "Comedy", "Viman Nagar, Pune", 299, 120),
    ("Classical Raag Mehfil", "Music", "Shivajinagar, Pune", 250, 150),
    ("Pune Food Festival", "Food", "Aundh, Pune", 150, 500),
    ("Photography Walk", "Workshop", "Shaniwar Wada, Pune", 200, 25),
    ("Startup Networking Night", "Business", "Kharadi, Pune", 399, 90),
    ("Sinhagad Trek", "Sports", "Sinhagad Fort, Pune", 450, 60),
    ("City Marathon", "Sports", "Balewadi, Pune", 500, 300),
    ("Art and Craft Exhibition", "Art", "Camp, Pune", 100, 250),
    ("Lavani Dance Show", "Dance", "Swargate, Pune", 300, 180),
    ("Book Lovers Meet", "Literature", "Deccan, Pune", 50, 70),
]

class Command(BaseCommand):
    def handle(self, *args, **options):
        added = 0
        for i, (title, cat, venue, price, seats) in enumerate(EVENTS):
            category, _ = Category.objects.get_or_create(name=cat)
            _, created = Event.objects.get_or_create(title=title, defaults=dict(
                description=f"Join us for {title} at {venue}.", category=category, venue=venue,
                starts_at=timezone.now() + timedelta(days=7 + i * 3), price=price,
                capacity=seats, available=seats))
            added += created
        self.stdout.write(f"{added} new events added. Total events: {Event.objects.count()}")
