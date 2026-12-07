from django.db import transaction

from products.models import Product
from .models import Order, OrderItem


@transaction.atomic
def restore_order_stock(order_id):

    order = Order.objects.select_for_update().get(
        id=order_id
    )

    # Prevent restoring stock multiple times.
    if order.stock_restored:
        return False

    # Never restore stock for a successfully paid order.
    if order.payment_status == "PAID":
        return False

    order_items = list(
        OrderItem.objects.filter(
            order=order
        ).order_by("id")
    )

    product_ids = sorted({
        item.product_id
        for item in order_items
        if item.product_id is not None
    })

    products = {
        product.id: product
        for product in Product.objects.select_for_update().filter(
            id__in=product_ids
        ).order_by("id")
    }

    for item in order_items:

        product = products.get(item.product_id)

        if product:
            product.stock += item.quantity

            product.save(
                update_fields=["stock"]
            )

    order.stock_restored = True
    order.save(
        update_fields=[
            "stock_restored",
            "updated_at"
        ]
    )

    return True