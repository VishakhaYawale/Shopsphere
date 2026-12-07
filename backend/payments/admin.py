from django.contrib import admin
from .models import Payment


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "order",
        "razorpay_order_id",
        "razorpay_payment_id",
        "amount",
        "status",
        "created_at",
    )

    list_filter = ("status", "currency")

    search_fields = (
        "razorpay_order_id",
        "razorpay_payment_id",
        "order__user__email",
    )

    readonly_fields = (
        "razorpay_order_id",
        "razorpay_payment_id",
        "payment_signature",
        "created_at",
        "updated_at",
    )