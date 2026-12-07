from django.db import models
from django.db.models import UniqueConstraint

class Payment(models.Model):

    PAYMENT_STATUS = [
        ("CREATED", "Created"),
        ("PAID", "Paid"),
        ("FAILED", "Failed"),
        ("REFUNDED", "Refunded"),
    ]

    order = models.ForeignKey(
        "orders.Order",
        on_delete=models.PROTECT,
        related_name="payments"
    )

    razorpay_order_id = models.CharField(
        max_length=100,
        unique=True
    )

    razorpay_payment_id = models.CharField(
        max_length=100,
        unique=True,
        null=True,
        blank=True
    )

    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )

    currency = models.CharField(
        max_length=10,
        default="INR"
    )

    status = models.CharField(
        max_length=20,
        choices=PAYMENT_STATUS,
        default="CREATED"
    )

    payment_signature = models.CharField(
        max_length=255,
        blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
            constraints = [
            UniqueConstraint(
                fields=["order"],
                name="unique_payment_per_shop_order"
            )
        ]

    def __str__(self):
        return f"{self.razorpay_order_id} - {self.status}"