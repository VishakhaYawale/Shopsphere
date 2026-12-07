
from rest_framework import serializers
from .models import CartItem


class CartItemSerializer(serializers.ModelSerializer):

    product_name = serializers.CharField(
        source="product.name",
        read_only=True
    )

    product_price = serializers.DecimalField(
        source="product.price",
        max_digits=10,
        decimal_places=2,
        read_only=True
    )

    product_stock = serializers.IntegerField(
        source="product.stock",
        read_only=True
    )

    product_image = serializers.SerializerMethodField()

    line_total = serializers.SerializerMethodField()

    class Meta:
        model = CartItem

        fields = [
            "id",
            "product",
            "product_name",
            "product_price",
            "product_stock",
            "product_image",
            "quantity",
            "line_total",
        ]

        read_only_fields = [
            "id",
            "product_name",
            "product_price",
            "product_stock",
            "product_image",
            "line_total",
        ]

    def get_product_image(self, obj):
        if obj.product.image:
            request = self.context.get("request")
            image_url = obj.product.image.url

            if request:
                return request.build_absolute_uri(image_url)

            return image_url

        return obj.product.image_url or None

    def get_line_total(self, obj):
        return obj.product.price * obj.quantity
