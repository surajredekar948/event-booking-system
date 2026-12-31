import uuid
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import F, Q

class Category(models.Model):
    name = models.CharField(max_length=60, unique=True)

class Event(models.Model):
    title = models.CharField(max_length=150)
    description = models.TextField()
    category = models.ForeignKey(Category, on_delete=models.PROTECT)
    venue = models.CharField(max_length=150)
    starts_at = models.DateTimeField()
    price = models.DecimalField(max_digits=9, decimal_places=2, validators=[MinValueValidator(0)])
    capacity = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    available = models.PositiveIntegerField()
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["starts_at"]
        constraints = [models.CheckConstraint(condition=Q(available__lte=F("capacity")), name="available_lte_capacity")]

def booking_code():
    return "BK-" + uuid.uuid4().hex[:10].upper()

class Booking(models.Model):
    code = models.CharField(max_length=13, unique=True, default=booking_code)
    user = models.ForeignKey(User, on_delete=models.PROTECT)
    event = models.ForeignKey(Event, on_delete=models.PROTECT)
    quantity = models.PositiveIntegerField()
    total = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=10, default="CONFIRMED",
                              choices=[("CONFIRMED", "Confirmed"), ("CANCELLED", "Cancelled")])
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [models.CheckConstraint(condition=Q(quantity__gt=0), name="quantity_gt_0")]

class Inquiry(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField()
    topic = models.CharField(max_length=60)
    booking_id = models.CharField(max_length=20, blank=True)
    message = models.TextField(max_length=2000)
    resolved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
