from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers
from .models import Booking, Category, Event, Inquiry

class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])
    email = serializers.EmailField(required=True)

    class Meta:
        model = User
        fields = ["id", "username", "email", "password", "is_staff", "date_joined"]
        read_only_fields = ["is_staff", "date_joined"]

    def create(self, data):
        return User.objects.create_user(**data)

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name"]

class EventSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)

    class Meta:
        model = Event
        fields = "__all__"
        read_only_fields = ["available"]

    def create(self, data):
        data["available"] = data["capacity"]
        return super().create(data)

    @transaction.atomic
    def update(self, instance, data):
        event = Event.objects.select_for_update().get(pk=instance.pk)
        booked = event.capacity - event.available
        capacity = data.get("capacity", event.capacity)
        if capacity < booked:
            raise serializers.ValidationError({"capacity": f"{booked} tickets are already booked."})
        event.available = capacity - booked
        return super().update(event, data)

class BookingSerializer(serializers.ModelSerializer):
    quantity = serializers.IntegerField(min_value=1)
    event_title = serializers.CharField(source="event.title", read_only=True)
    venue = serializers.CharField(source="event.venue", read_only=True)
    starts_at = serializers.DateTimeField(source="event.starts_at", read_only=True)
    username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = Booking
        fields = ["id", "code", "username", "event", "event_title", "venue", "starts_at",
                  "quantity", "total", "status", "created_at"]
        read_only_fields = ["code", "total", "status", "created_at"]

    @transaction.atomic
    def create(self, data):
        # Row lock stops two people from buying the same last ticket
        event = Event.objects.select_for_update().get(pk=data["event"].pk)
        qty = data["quantity"]
        if not event.is_active or event.starts_at <= timezone.now():
            raise serializers.ValidationError({"event": "This event is not open for booking."})
        if qty > event.available:
            raise serializers.ValidationError({"quantity": f"Only {event.available} tickets left."})
        event.available -= qty
        event.save(update_fields=["available"])
        return Booking.objects.create(user=self.context["request"].user, event=event,
                                      quantity=qty, total=event.price * qty)

class InquirySerializer(serializers.ModelSerializer):
    class Meta:
        model = Inquiry
        fields = "__all__"
        read_only_fields = ["resolved", "created_at"]
