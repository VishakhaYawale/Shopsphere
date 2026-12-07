
from rest_framework import generics, permissions, filters
from django_filters.rest_framework import DjangoFilterBackend

from .models import Product
from .serializers import ProductSerializer


class ProductListView(generics.ListAPIView):

    serializer_class = ProductSerializer

    permission_classes = [permissions.AllowAny]

    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]

    filterset_fields = ["category", "category__slug"]

    search_fields = ["name", "description"]

    ordering_fields = ["price", "created_at"]

    def get_queryset(self):
        queryset = Product.objects.filter(
            is_active=True,
            category__is_active=True
        )

        min_price = self.request.query_params.get("min_price")
        max_price = self.request.query_params.get("max_price")

        if min_price:
            queryset = queryset.filter(price__gte=min_price)

        if max_price:
            queryset = queryset.filter(price__lte=max_price)

        return queryset.select_related("category")


class ProductDetailView(generics.RetrieveAPIView):

    serializer_class = ProductSerializer

    permission_classes = [permissions.AllowAny]

    lookup_field = "slug"

    queryset = Product.objects.filter(
        is_active=True,
        category__is_active=True
    ).select_related("category")
