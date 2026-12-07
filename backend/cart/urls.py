
from django.urls import path

from .views import (
    CartListView,
    AddToCartView,
    UpdateCartItemView,
    RemoveCartItemView,
)

urlpatterns = [
    path("", CartListView.as_view(), name="cart-list"),
    path("add/", AddToCartView.as_view(), name="cart-add"),
    path("update/<int:pk>/", UpdateCartItemView.as_view(), name="cart-update"),
    path("remove/<int:pk>/", RemoveCartItemView.as_view(), name="cart-remove"),
]
