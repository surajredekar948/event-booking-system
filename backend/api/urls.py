from django.urls import path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenBlacklistView, TokenObtainPairView
from . import views

router = DefaultRouter()
router.register("events", views.Events, basename="event")
router.register("bookings", views.Bookings, basename="booking")
router.register("inquiries", views.Inquiries)
router.register("categories", views.Categories)

urlpatterns = [
    path("auth/register/", views.Register.as_view()),
    path("auth/login/", TokenObtainPairView.as_view()),
    path("auth/logout/", TokenBlacklistView.as_view()),
    path("auth/profile/", views.Profile.as_view()),
    path("admin/stats/", views.stats),
    path("admin/users/", views.Users.as_view()),
] + router.urls
