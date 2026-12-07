
from django.contrib import admin
from .models import Product


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "name",
        "category",
        "price",
        "stock",
        "is_active",
    )

    search_fields = ("name",)

    list_filter = ("category", "is_active")

    readonly_fields = ("created_at", "updated_at")

    prepopulated_fields = {
        "slug": ("name",)
    }
