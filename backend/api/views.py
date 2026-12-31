from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Count, Q, Sum
from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework import generics, permissions, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from .models import Booking, Category, Event, Inquiry
from .serializers import *

class AdminOrReadOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.method in permissions.SAFE_METHODS or request.user.is_staff

class Register(generics.CreateAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.AllowAny]

class Profile(generics.RetrieveAPIView):
    serializer_class = UserSerializer
    def get_object(self):
        return self.request.user

class Users(generics.ListAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAdminUser]
    queryset = User.objects.order_by("-date_joined")

class Categories(viewsets.ModelViewSet):
    queryset = Category.objects.order_by("name")
    serializer_class = CategorySerializer
    permission_classes = [AdminOrReadOnly]
    http_method_names = ["get", "post", "patch"]

class Events(viewsets.ModelViewSet):
    serializer_class = EventSerializer
    permission_classes = [AdminOrReadOnly]

    def get_queryset(self):
        qs = Event.objects.select_related("category")
        p = self.request.query_params
        if not self.request.user.is_staff:
            qs = qs.filter(is_active=True)
        if self.action == "list":
            if not (self.request.user.is_staff and p.get("all")):
                qs = qs.filter(is_active=True, starts_at__gt=timezone.now())
            if p.get("search"):
                qs = qs.filter(Q(title__icontains=p["search"]) | Q(venue__icontains=p["search"]))
            if p.get("category", "").isdigit():
                qs = qs.filter(category_id=p["category"])
            if p.get("date"):
                try:
                    day = parse_date(p["date"])
                except ValueError:
                    day = None
                if not day:
                    raise ValidationError({"date": "Use YYYY-MM-DD."})
                qs = qs.filter(starts_at__date=day)
        return qs

    def perform_destroy(self, event):
        event.is_active = False
        event.save(update_fields=["is_active"])

class Bookings(viewsets.ModelViewSet):
    serializer_class = BookingSerializer
    http_method_names = ["get", "post"]

    def get_queryset(self):
        qs = Booking.objects.select_related("event", "user")
        user = self.request.user
        if not user.is_staff or self.request.query_params.get("mine"):
            qs = qs.filter(user_id=user.id)
        return qs

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def cancel(self, request, pk=None):
        booking = self.get_object()
        booking = Booking.objects.select_for_update().get(pk=booking.pk)
        event = Event.objects.select_for_update().get(pk=booking.event_id)
        if booking.status == "CANCELLED":
            raise ValidationError({"detail": "Booking is already cancelled."})
        if event.starts_at <= timezone.now():
            raise ValidationError({"detail": "Past events cannot be cancelled."})
        booking.status = "CANCELLED"
        booking.save(update_fields=["status"])
        event.available += booking.quantity
        event.save(update_fields=["available"])
        return Response(self.get_serializer(booking).data)

@api_view(["GET"])
@permission_classes([permissions.IsAdminUser])
def stats(request):
    ok = Q(booking__status="CONFIRMED")
    return Response({
        "users": User.objects.count(),
        "events": Event.objects.count(),
        "upcoming": Event.objects.filter(is_active=True, starts_at__gt=timezone.now()).count(),
        "bookings": Booking.objects.count(),
        "confirmed": Booking.objects.filter(status="CONFIRMED").count(),
        "cancelled": Booking.objects.filter(status="CANCELLED").count(),
        "per_event": list(Event.objects.values("id", "title", "capacity", "available").annotate(
            bookings=Count("booking", filter=ok), revenue=Sum("booking__total", filter=ok))),
    })

class Inquiries(viewsets.ModelViewSet):
    """Anyone can send an enquiry; only the admin can read or resolve them."""
    queryset = Inquiry.objects.all()
    serializer_class = InquirySerializer
    http_method_names = ["get", "post"]

    def get_permissions(self):
        if self.action == "create":
            return [permissions.AllowAny()]
        return [permissions.IsAdminUser()]

    @action(detail=True, methods=["post"])
    def resolve(self, request, pk=None):
        inquiry = self.get_object()
        inquiry.resolved = True
        inquiry.save(update_fields=["resolved"])
        return Response(self.get_serializer(inquiry).data)
