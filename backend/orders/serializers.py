
from rest_framework import serializers
from .models import Order, OrderItem , OrderStatusHistory


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = [
            "id",
            "product",
            "product_name",
            "product_price",
            "quantity",
            "line_total",
        ]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "order_number",
            "full_name",
            "phone",
            "address_line1",
            "address_line2",
            "landmark",
            "city",
            "state",
            "postal_code",
            "country",
            "subtotal",
            "discount_amount",
            "delivery_fee",
            "total_amount",
            "order_status",
            "payment_status",
            "items",
            "created_at",
        ]


class CheckoutSerializer(serializers.Serializer):
    address_id = serializers.IntegerField(min_value=1)
    
class OrderStatusUpdateSerializer(serializers.Serializer):
    
    order_status = serializers.ChoiceField(
        choices=[
            ("SHIPPED", "Shipped"),
            ("DELIVERED", "Delivered"),
        ]
    )

class OrderStatusHistorySerializer(serializers.ModelSerializer):
    
    changed_by_email = serializers.EmailField(
        source="changed_by.email",
        read_only=True,
        allow_null=True
    )

    class Meta:
        model = OrderStatusHistory
        fields = [
            "id",
            "status",
            "note",
            "changed_by_email",
            "created_at",
        ]