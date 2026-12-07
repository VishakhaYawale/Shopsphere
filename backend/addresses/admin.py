
from django.contrib import admin
from .models import Address


@admin.register(Address)
class AddressAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "full_name",
        "phone",
        "city",
        "state",
        "postal_code",
        "is_default",
        "user",
    )

    search_fields = (
        "full_name",
        "phone",
        "city",
        "postal_code",
        "user__email",
    )

    list_filter = ("city", "state", "is_default")
