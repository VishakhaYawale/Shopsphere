
from django.db import transaction
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from products.models import Product
from .models import CartItem
from .serializers import CartItemSerializer


class CartListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        cart_items = CartItem.objects.filter(
            user=request.user,
            product__is_active=True
        ).select_related("product")

        serializer = CartItemSerializer(cart_items, many=True)

        subtotal = sum(
            item.product.price * item.quantity
            for item in cart_items
        )

        return Response({
            "items": serializer.data,
            "total_items": sum(item.quantity for item in cart_items),
            "subtotal": subtotal
        })


class AddToCartView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        product_id = request.data.get("product_id")
        quantity = request.data.get("quantity", 1)

        try:
            quantity = int(quantity)
            if quantity < 1:
                raise ValueError
        except (TypeError, ValueError):
            return Response(
                {"error": "Quantity must be a positive integer."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            product = Product.objects.select_for_update().get(
                id=product_id,
                is_active=True,
                category__is_active=True
            )
        except (Product.DoesNotExist, ValueError, TypeError):
            return Response(
                {"error": "Product not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        cart_item, created = CartItem.objects.get_or_create(
            user=request.user,
            product=product,
            defaults={"quantity": quantity}
        )

        if not created:
            cart_item.quantity += quantity

        if cart_item.quantity > product.stock:
            return Response(
                {"error": f"Only {product.stock} units are available."},
                status=status.HTTP_400_BAD_REQUEST
            )

        cart_item.save()

        return Response({
            "message": "Product added to cart successfully.",
            "cart_item": CartItemSerializer(cart_item).data
        }, status=status.HTTP_201_CREATED)


class UpdateCartItemView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, pk):
        try:
            quantity = int(request.data.get("quantity"))
            if quantity < 1:
                raise ValueError
        except (TypeError, ValueError):
            return Response(
                {"error": "Quantity must be a positive integer."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            cart_item = CartItem.objects.select_related("product").get(
                id=pk,
                user=request.user
            )
        except CartItem.DoesNotExist:
            return Response(
                {"error": "Cart item not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if not cart_item.product.is_active:
            return Response(
                {"error": "This product is no longer available."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if quantity > cart_item.product.stock:
            return Response(
                {"error": f"Only {cart_item.product.stock} units are available."},
                status=status.HTTP_400_BAD_REQUEST
            )

        cart_item.quantity = quantity
        cart_item.save()

        return Response({
            "message": "Cart quantity updated successfully.",
            "cart_item": CartItemSerializer(cart_item).data
        })


class RemoveCartItemView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, pk):
        deleted_count, _ = CartItem.objects.filter(
            id=pk,
            user=request.user
        ).delete()

        if deleted_count == 0:
            return Response(
                {"error": "Cart item not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        return Response(
            {"message": "Product removed from cart successfully."},
            status=status.HTTP_200_OK
        )
