from django.urls import path
from .views import CreatePaymentOrderView, VerifyPaymentView 
from .views import RazorpayWebhookView

urlpatterns = [
    path(
        "create-order/",
        CreatePaymentOrderView.as_view(),
        name="create-payment-order"
    ),
    path(
        "verify/",
        VerifyPaymentView.as_view(),
        name="verify-payment"
    ),
    path(
        "webhook/",
         RazorpayWebhookView.as_view(),
         name="razorpay-webhook"
    ),
    
   
]