from django.urls import path

from .views import (
    CheckoutView,
    OrderListView,
    OrderDetailView,
    CancelOrderView,
    AdminOrderStatusUpdateView,
    OrderTrackingView,
)

urlpatterns = [
    path("checkout/", CheckoutView.as_view(), name="checkout"),
    path("", OrderListView.as_view(), name="order-list"),
    path("<int:pk>/", OrderDetailView.as_view(), name="order-detail"),
    path("<int:pk>/cancel/", CancelOrderView.as_view(), name="cancel-order"),
    path(
    "<int:pk>/status/",
    AdminOrderStatusUpdateView.as_view(),
    name="admin-order-status-update"
),
    path(
    "<int:pk>/tracking/",
    OrderTrackingView.as_view(),
    name="order-tracking"
),
]