import uuid
import json
import hmac
import hashlib
import logging

import razorpay

from decimal import Decimal

from django.conf import settings
from django.db import transaction
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions, status

from razorpay.errors import SignatureVerificationError

from orders.models import Order, OrderStatusHistory
from .models import Payment
from .serializers import VerifyPaymentSerializer


logger = logging.getLogger(__name__)


def get_razorpay_client():
    if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
        raise ValueError("Razorpay credentials are not configured.")

    return razorpay.Client(
        auth=(
            settings.RAZORPAY_KEY_ID,
            settings.RAZORPAY_KEY_SECRET
        )
    )


class CreatePaymentOrderView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):

        order_id = request.data.get("order_id")

        if not order_id:
            return Response(
                {"error": "order_id is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        order = get_object_or_404(
            Order.objects.select_for_update(),
            id=order_id,
            user=request.user
        )

        if order.payment_status == "PAID":
            return Response(
                {"error": "This order has already been paid."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if order.order_status in ["CANCELLED", "DELIVERED"]:
            return Response(
                {"error": "Payment cannot be initiated for this order."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Reuse an existing Razorpay order if payment is still pending.
        existing_payment = Payment.objects.filter(
        order=order
        ).first()

        if existing_payment and existing_payment.status == "CREATED":
                return Response({
                "message": "Payment order already exists.",
                "key_id": settings.RAZORPAY_KEY_ID,
                "razorpay_order_id": existing_payment.razorpay_order_id,
                "amount": int(existing_payment.amount * 100),
                "currency": existing_payment.currency,
                "shop_order_id": order.id,
            })

        if existing_payment and existing_payment.status == "PAID":
            return Response(
                {"error": "This order has already been paid."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            client = get_razorpay_client()

            amount_in_paise = int(
                (order.total_amount * Decimal("100")).quantize(Decimal("1"))
            )

            razorpay_order = client.order.create({
                "amount": amount_in_paise,
                "currency": "INR",
                "receipt": f"shop-{order.id}-{uuid.uuid4().hex[:12]}",
                "notes": {
                    "shop_order_id": str(order.id),
                    "customer_email": request.user.email,
                }
            })

            if existing_payment:
                # Reuse the existing database record after a failed attempt.
                existing_payment.razorpay_order_id = razorpay_order["id"]
                existing_payment.razorpay_payment_id = None
                existing_payment.payment_signature = ""
                existing_payment.amount = order.total_amount
                existing_payment.currency = "INR"
                existing_payment.status = "CREATED"

                existing_payment.save()

                payment = existing_payment

            else:
                payment = Payment.objects.create(
                    order=order,
                    razorpay_order_id=razorpay_order["id"],
                    amount=order.total_amount,
                    currency="INR",
                    status="CREATED"
                )

            return Response({
                "message": "Razorpay order created successfully.",
                "key_id": settings.RAZORPAY_KEY_ID,
                "razorpay_order_id": payment.razorpay_order_id,
                "amount": amount_in_paise,
                "currency": "INR",
                "shop_order_id": order.id,
            }, status=status.HTTP_201_CREATED)

        except ValueError as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        except Exception:
            logger.exception("Unable to create Razorpay payment order.")

            return Response(
                {"error": "Unable to create Razorpay payment order. Please try again."},
                status=status.HTTP_502_BAD_GATEWAY
            )
            
class VerifyPaymentView(APIView):
    
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):

        serializer = VerifyPaymentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        razorpay_order_id = serializer.validated_data["razorpay_order_id"]
        razorpay_payment_id = serializer.validated_data["razorpay_payment_id"]
        razorpay_signature = serializer.validated_data["razorpay_signature"]

        # Find payment belonging to the logged-in user.
        payment = get_object_or_404(
            Payment.objects.select_for_update().select_related("order"),
            razorpay_order_id=razorpay_order_id,
            order__user=request.user
        )

        order = payment.order

        # Handle duplicate verification requests.
        if payment.status == "PAID":
            if payment.razorpay_payment_id == razorpay_payment_id:
                return Response({
                    "message": "Payment has already been verified.",
                    "payment_status": "PAID",
                    "order_status": order.order_status,
                    "order_id": order.id,
                })

            return Response(
                {"error": "This order has already been paid using another transaction."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if payment.status != "CREATED":
            return Response(
                {"error": "This payment cannot be verified in its current state."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if order.payment_status == "PAID":
            return Response(
                {"error": "This order is already marked as paid."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            client = get_razorpay_client()

            # 1. Verify Razorpay signature.
            client.utility.verify_payment_signature({
                "razorpay_order_id": razorpay_order_id,
                "razorpay_payment_id": razorpay_payment_id,
                "razorpay_signature": razorpay_signature,
            })

            # 2. Fetch actual payment details from Razorpay.
            razorpay_payment = client.payment.fetch(
                razorpay_payment_id
            )

        except SignatureVerificationError:
            return Response(
                {"error": "Invalid payment signature."},
                status=status.HTTP_400_BAD_REQUEST
            )

        except ValueError as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        except Exception:
            logger.exception("Razorpay payment verification failed.")

            return Response(
                {"error": "Unable to verify payment with Razorpay."},
                status=status.HTTP_502_BAD_GATEWAY
            )

        # 3. Validate actual Razorpay payment information.
        expected_amount = int(
            (payment.amount * Decimal("100")).quantize(Decimal("1"))
        )

        if razorpay_payment.get("order_id") != razorpay_order_id:
            return Response(
                {"error": "Payment does not belong to this Razorpay order."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if razorpay_payment.get("amount") != expected_amount:
            return Response(
                {"error": "Payment amount does not match the order amount."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if razorpay_payment.get("currency") != payment.currency:
            return Response(
                {"error": "Payment currency does not match."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if razorpay_payment.get("status") != "captured":
            return Response(
                {
                    "error": "Payment has not been captured yet.",
                    "razorpay_payment_status": razorpay_payment.get("status")
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # 4. Update database only after all validations succeed.
        payment.razorpay_payment_id = razorpay_payment_id
        payment.payment_signature = razorpay_signature
        payment.status = "PAID"

        payment.save(update_fields=[
            "razorpay_payment_id",
            "payment_signature",
            "status",
            "updated_at",
        ])
# Check whether the order was already confirmed.
        already_confirmed = order.order_status == "CONFIRMED"

        order.payment_status = "PAID"
        order.order_status = "CONFIRMED"

        order.save(update_fields=[
            "payment_status",
            "order_status",
            "updated_at",
        ])

# Add tracking history only once.
        if not already_confirmed:
          OrderStatusHistory.objects.create(
        order=order,
        status="CONFIRMED",
        changed_by=request.user,
        note="Payment received successfully. Order confirmed."
    )
        return Response({
            "message": "Payment verified successfully.",
            "payment_status": payment.status,
            "order_status": order.order_status,
            "order_id": order.id,
            "razorpay_payment_id": payment.razorpay_payment_id,
        }, status=status.HTTP_200_OK)


@method_decorator(csrf_exempt, name="dispatch")
class RazorpayWebhookView(APIView):
    
    authentication_classes = []
    permission_classes = []

    def post(self, request):

        webhook_secret = settings.RAZORPAY_WEBHOOK_SECRET

        if not webhook_secret:
            return HttpResponse(
                "Webhook secret is not configured",
                status=500
            )

        # 1. Verify webhook signature.
        received_signature = request.headers.get(
            "X-Razorpay-Signature", ""
        )

        expected_signature = hmac.new(
            webhook_secret.encode("utf-8"),
            request.body,
            hashlib.sha256
        ).hexdigest()

        if not hmac.compare_digest(
            expected_signature,
            received_signature
        ):
            return HttpResponse(
                "Invalid webhook signature",
                status=400
            )

        try:
            payload = json.loads(request.body)

            event = payload.get("event")

            if event not in [
                "payment.captured",
                "payment.failed"
            ]:
                return HttpResponse(
                    "Event ignored",
                    status=200
                )

            payment_entity = (
                payload.get("payload", {})
                .get("payment", {})
                .get("entity", {})
            )

            razorpay_order_id = payment_entity.get("order_id")
            razorpay_payment_id = payment_entity.get("id")
            razorpay_amount = payment_entity.get("amount")
            razorpay_currency = payment_entity.get("currency")
            razorpay_status = payment_entity.get("status")

            # 2. Validate required payment information.
            if not all([
                razorpay_order_id,
                razorpay_payment_id,
                razorpay_amount is not None,
                razorpay_currency,
                razorpay_status
            ]):
                return HttpResponse(
                    "Missing payment information",
                    status=400
                )

            # 3. Find the current payment attempt.
            with transaction.atomic():

                payment = (
                    Payment.objects
                    .select_for_update()
                    .select_related("order")
                    .filter(
                        razorpay_order_id=razorpay_order_id
                    )
                    .first()
                )

                if not payment:
                    # This may be an old payment attempt.
                    return HttpResponse(
                        "Payment attempt not found",
                        status=200
                    )

                order = payment.order

                # 4. Validate amount and currency.
                expected_amount = int(
                    (payment.amount * Decimal("100")).quantize(
                        Decimal("1")
                    )
                )

                if razorpay_amount != expected_amount:
                    return HttpResponse(
                        "Payment amount mismatch",
                        status=400
                    )

                if razorpay_currency != payment.currency:
                    return HttpResponse(
                        "Payment currency mismatch",
                        status=400
                    )

                # 5. Process captured payment.
                if event == "payment.captured":

                    if razorpay_status != "captured":
                        return HttpResponse(
                            "Payment is not captured",
                            status=400
                        )

                    # Ignore duplicate or conflicting payment events.
                    if payment.status == "PAID":
                        return HttpResponse(
                            "Payment already processed",
                            status=200
                        )

                    if (
                        payment.status == "FAILED"
                        and payment.razorpay_payment_id != razorpay_payment_id
                    ):
                        return HttpResponse(
                            "Payment attempt mismatch",
                            status=200
                        )

                    if order.payment_status == "PAID":
                        return HttpResponse(
                            "Order already paid",
                            status=200
                        )

                    payment.status = "PAID"
                    payment.razorpay_payment_id = razorpay_payment_id

                    payment.save(update_fields=[
                      "status",
                      "razorpay_payment_id",
                      "updated_at"
                     ])

# Check whether the order was already confirmed.
                    already_confirmed = order.order_status == "CONFIRMED"

                    order.payment_status = "PAID"
                    order.order_status = "CONFIRMED"

                    order.save(update_fields=[
                    "payment_status",
                    "order_status",
                    "updated_at"
                   ])

# Webhooks have no logged-in user, so changed_by is None.
                if not already_confirmed:
                   OrderStatusHistory.objects.create(
        order=order,
        status="CONFIRMED",
        changed_by=None,
        note="Payment received successfully. Order confirmed."
    )

                # 6. Process failed payment.
                elif event == "payment.failed":

                    if razorpay_status != "failed":
                        return HttpResponse(
                            "Payment failure status mismatch",
                            status=400
                        )

                    if payment.status == "CREATED":

                        payment.status = "FAILED"
                        payment.razorpay_payment_id = razorpay_payment_id

                        payment.save(update_fields=[
                            "status",
                            "razorpay_payment_id",
                            "updated_at"
                        ])

                        if order.payment_status != "PAID":
                            order.payment_status = "FAILED"

                            order.save(update_fields=[
                                "payment_status",
                                "updated_at"
                            ])

            return HttpResponse(
                "Webhook processed",
                status=200
            )

        except json.JSONDecodeError:
            return HttpResponse(
                "Invalid JSON payload",
                status=400
            )

        except Exception:
            logger.exception("Razorpay webhook processing failed.")

            return HttpResponse(
                "Webhook processing failed",
                status=500
            )