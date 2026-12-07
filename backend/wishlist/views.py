
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from products.models import Product
from .models import WishlistItem
from .serializers import WishlistItemSerializer


class WishlistListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        wishlist_items = WishlistItem.objects.filter(
            user=request.user,
            product__is_active=True,
            product__category__is_active=True
        ).select_related("product", "product__category")

        serializer = WishlistItemSerializer(
            wishlist_items,
            many=True
        )

        return Response({
            "total_items": wishlist_items.count(),
            "items": serializer.data
        })


class AddToWishlistView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        product_id = request.data.get("product_id")

        try:
            product = Product.objects.get(
                id=product_id,
                is_active=True,
                category__is_active=True
            )
        except (Product.DoesNotExist, ValueError, TypeError):
            return Response(
                {"error": "Product not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        wishlist_item, created = WishlistItem.objects.get_or_create(
            user=request.user,
            product=product
        )

        return Response(
            {
                "message": (
                    "Product added to wishlist successfully."
                    if created
                    else "Product is already in your wishlist."
                ),
                "wishlist_item": WishlistItemSerializer(
                    wishlist_item
                ).data
            },
            status=(
                status.HTTP_201_CREATED
                if created
                else status.HTTP_200_OK
            )
        )


class RemoveFromWishlistView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, pk):
        deleted_count, _ = WishlistItem.objects.filter(
            id=pk,
            user=request.user
        ).delete()

        if deleted_count == 0:
            return Response(
                {"error": "Wishlist item not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        return Response({
            "message": "Product removed from wishlist successfully."
        })
