
from decimal import Decimal

from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from addresses.models import Address
from cart.models import CartItem
from products.models import Product

from .models import Order, OrderItem , OrderStatusHistory
from .serializers import (OrderSerializer, CheckoutSerializer , OrderStatusUpdateSerializer ,OrderStatusHistorySerializer)

from .stock_utils import restore_order_stock

DELIVERY_CHARGE = Decimal("40.00")
FREE_DELIVERY_LIMIT = Decimal("200.00")


class CheckoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):

        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        address = get_object_or_404(
            Address,
            id=serializer.validated_data["address_id"],
            user=request.user
        )

        cart_items = list(
            CartItem.objects.filter(
                user=request.user
            ).select_related(
                "product",
                "product__category"
            ).order_by("id")
        )

        if not cart_items:
            return Response(
                {"error": "Your cart is empty."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Lock products while checking stock and creating the order.
        product_ids = sorted({
            item.product_id for item in cart_items
        })

        locked_products = {
            product.id: product
            for product in Product.objects.select_for_update().filter(
                id__in=product_ids
            ).order_by("id")
        }

        subtotal = Decimal("0.00")

        for item in cart_items:
            product = locked_products.get(item.product_id)

            if (
                product is None
                or not product.is_active
                or not product.category.is_active
            ):
                return Response(
                    {
                        "error": (
                            f"{item.product.name} is no longer available."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            if item.quantity > product.stock:
                return Response(
                    {
                        "error": (
                            f"Only {product.stock} units of "
                            f"{product.name} are available."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            subtotal += product.price * item.quantity

        # No discount is applied yet.
        # We'll implement validated discount rules separately.
        # Calculate total quantity of products in the cart.
        total_quantity = sum(
        item.quantity for item in cart_items
         )

# Apply discount based on total quantity.
        if total_quantity >= 6:
         discount_percentage = Decimal("15")

        elif total_quantity >= 4:
         discount_percentage = Decimal("10")

        elif total_quantity >= 2:
         discount_percentage = Decimal("5")

        else:
         discount_percentage = Decimal("0")

# Calculate discount on subtotal.
        discount_amount = (
    subtotal * discount_percentage / Decimal("100")
).quantize(Decimal("0.01"))

        delivery_fee = (
            Decimal("0.00")
            if subtotal >= FREE_DELIVERY_LIMIT
            else DELIVERY_CHARGE
        )

        total_amount = (
            subtotal - discount_amount + delivery_fee
        )

        order = Order.objects.create(
            user=request.user,

            full_name=address.full_name,
            phone=address.phone,
            address_line1=address.address_line1,
            address_line2=address.address_line2,
            landmark=address.landmark,
            city=address.city,
            state=address.state,
            postal_code=address.postal_code,
            country=address.country,

            subtotal=subtotal,
            discount_amount=discount_amount,
            delivery_fee=delivery_fee,
            total_amount=total_amount,

            order_status="PENDING",
            payment_status="PENDING",
        )
        
        OrderStatusHistory.objects.create(
        order=order,
        status="PENDING",
        changed_by=request.user,
        note="Order placed successfully."
       )
        
        order_items = []

        for item in cart_items:
            product = locked_products[item.product_id]

            order_items.append(
                OrderItem(
                    order=order,
                    product=product,
                    product_name=product.name,
                    product_price=product.price,
                    quantity=item.quantity,
                    line_total=product.price * item.quantity,
                )
            )

        OrderItem.objects.bulk_create(order_items)

        # Reserve stock when the order is created.
        for item in cart_items:
            product = locked_products[item.product_id]
            product.stock -= item.quantity
            product.save(update_fields=["stock"])

        # Clear the customer's cart after successful order creation.
        CartItem.objects.filter(user=request.user).delete()

        return Response(
            {
                "message": "Order created successfully.",
                "order": OrderSerializer(order).data,
            },
            status=status.HTTP_201_CREATED
        )


class OrderListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        orders = Order.objects.filter(
            user=request.user
        ).prefetch_related("items")

        serializer = OrderSerializer(orders, many=True)

        return Response({
            "total_orders": orders.count(),
            "orders": serializer.data
        })


class OrderDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        order = get_object_or_404(
            Order.objects.prefetch_related("items"),
            id=pk,
            user=request.user
        )

        serializer = OrderSerializer(order)

        return Response({
            "order": serializer.data
        })

class CancelOrderView(APIView):
    
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):

        order = get_object_or_404(
            Order.objects.select_for_update(),
            id=pk,
            user=request.user
        )

        # Already cancelled?
        if order.order_status == "CANCELLED":
            return Response(
                {"message": "This order is already cancelled."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Paid orders cannot use this cancellation flow.
        if order.payment_status == "PAID":
            return Response(
                {"error": "Paid orders cannot be cancelled using this API."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Only pending orders can be cancelled.
        if order.order_status != "PENDING":
            return Response(
                {"error": "Only pending orders can be cancelled."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Restore reserved stock.
        restored = restore_order_stock(order.id)

        if not restored:
            return Response(
                {"error": "Stock could not be restored for this order."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Update order status.
        order.order_status = "CANCELLED"

        order.save(
    update_fields=[
        "order_status",
        "updated_at"
    ]
)

# Get the latest values saved in the database.
        order.refresh_from_db()
        
        OrderStatusHistory.objects.create(
    order=order,
    status="CANCELLED",
    changed_by=request.user,
    note="Order cancelled by customer."
)

        return Response({
            "message": "Order cancelled successfully.",
            "order_id": order.id,
            "order_status": order.order_status,
            "stock_restored": order.stock_restored
        }, status=status.HTTP_200_OK)
        
class AdminOrderStatusUpdateView(APIView):
    
    permission_classes = [permissions.IsAdminUser]

    @transaction.atomic
    def patch(self, request, pk):

        order = get_object_or_404(
            Order.objects.select_for_update(),
            id=pk
        )

        serializer = OrderStatusUpdateSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        new_status = serializer.validated_data["order_status"]

        # Do not update cancelled or delivered orders.
        if order.order_status in ["CANCELLED", "DELIVERED"]:
            return Response(
                {"error": "This order cannot be updated."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Payment must be completed before shipping.
        if order.payment_status != "PAID":
            return Response(
                {"error": "Only paid orders can be shipped or delivered."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # CONFIRMED -> SHIPPED
        if (
            order.order_status == "CONFIRMED"
            and new_status == "SHIPPED"
        ):
            order.order_status = "SHIPPED"

        # SHIPPED -> DELIVERED
        elif (
            order.order_status == "SHIPPED"
            and new_status == "DELIVERED"
        ):
            order.order_status = "DELIVERED"

        else:
            return Response(
                {
                    "error": (
                        f"Cannot change order from "
                        f"{order.order_status} to {new_status}."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        order.save(
            update_fields=[
                "order_status",
                "updated_at"
            ]
        )
        
        OrderStatusHistory.objects.create(
    order=order,
    status=order.order_status,
    changed_by=request.user,
    note=f"Order status updated to {order.order_status} by admin."
)

        return Response({
            "message": "Order status updated successfully.",
            "order": OrderSerializer(order).data
        }, status=status.HTTP_200_OK)
        
class OrderTrackingView(APIView):
    
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):

        order = get_object_or_404(
            Order.objects.prefetch_related("status_history"),
            id=pk,
            user=request.user
        )

        history = OrderStatusHistorySerializer(
            order.status_history.all(),
            many=True
        )

        return Response({
            "order_id": order.id,
            "order_number": order.order_number,
            "current_status": order.order_status,
            "payment_status": order.payment_status,
            "tracking_history": history.data
        })