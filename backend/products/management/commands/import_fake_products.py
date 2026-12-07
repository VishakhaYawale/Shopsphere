
import json
from decimal import Decimal
from urllib.request import Request, urlopen

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils.text import slugify

from categories.models import Category
from products.models import Product


FAKE_STORE_API_URL = "https://fakestoreapi.com/products"

# Fake Store prices are in USD.
# This is a demo conversion rate, not a live exchange rate.
USD_TO_INR = Decimal("85.00")

# Give imported products initial stock in our own database.
DEFAULT_STOCK = 10


class Command(BaseCommand):
    help = "Import products from Fake Store API into the ShopSphere database"

    def handle(self, *args, **options):
        self.stdout.write("Fetching products from Fake Store API...")

        try:
            request = Request(
                FAKE_STORE_API_URL,
                headers={"User-Agent": "ShopSphere-Product-Importer"},
            )

            with urlopen(request, timeout=30) as response:
                products_data = json.loads(response.read().decode("utf-8"))

        except Exception as error:
            raise CommandError(
                f"Unable to fetch products: {error}"
            )

        if not isinstance(products_data, list):
            raise CommandError("Unexpected response from Fake Store API.")

        created_count = 0
        updated_count = 0

        with transaction.atomic():
            for item in products_data:
                external_id = item.get("id")
                title = item.get("title", "").strip()
                description = item.get("description", "")
                external_category = item.get("category", "").strip()
                image_url = item.get("image", "")

                if not external_id or not title or not external_category:
                    self.stdout.write(
                        self.style.WARNING(
                            f"Skipping invalid product: {item}"
                        )
                    )
                    continue

                category_name = external_category.title()
                category_slug = slugify(external_category)

                category = Category.objects.filter(
                    name__iexact=category_name
                ).first()

                if category is None:
                    category = Category.objects.filter(
                        slug=category_slug
                    ).first()

                if category is None:
                    category = Category.objects.create(
                        name=category_name,
                        slug=category_slug,
                        description=f"Products in {category_name}",
                    )

                usd_price = Decimal(str(item.get("price", 0)))
                inr_price = (usd_price * USD_TO_INR).quantize(
                    Decimal("0.01")
                )

                rating = item.get("rating", {})

                specifications = {
                    "source": "Fake Store API",
                    "external_category": external_category,
                    "rating": rating.get("rate"),
                    "review_count": rating.get("count"),
                    "original_currency": "USD",
                    "conversion_rate": str(USD_TO_INR),
                }

                product, created = Product.objects.update_or_create(
                    external_id=external_id,
                    defaults={
                        "category": category,
                        "name": title[:200],
                        "description": description,
                        "price": inr_price,
                        "stock": DEFAULT_STOCK,
                        "image_url": image_url,
                        "specifications": specifications,
                        "is_active": True,
                    },
                )

                if created:
                    created_count += 1
                    self.stdout.write(f"Imported: {product.name}")
                else:
                    updated_count += 1
                    self.stdout.write(f"Updated: {product.name}")

        self.stdout.write("")
        self.stdout.write(
            self.style.SUCCESS(
                f"Import completed! Created: {created_count}, "
                f"Updated: {updated_count}, "
                f"Total received: {len(products_data)}"
            )
        )
