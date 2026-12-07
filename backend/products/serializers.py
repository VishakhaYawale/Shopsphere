
from rest_framework import serializers
from .models import Product


class ProductSerializer(serializers.ModelSerializer):

    category_name = serializers.CharField(
        source="category.name",
        read_only=True
    )
    
    rating = serializers.SerializerMethodField()
    review_count = serializers.SerializerMethodField()


    class Meta:
        model = Product

        fields = [
            "id",
            "external_id",
            "category",
            "category_name",
            "name",
            "slug",
            "description",
            "price",
            "original_price",
            "stock",
            "image",
             "image_url",
             "rating",
            "review_count",
            "specifications",
            "is_active",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "external_id",
            "created_at",
            
        ]
        
    def get_rating(self, obj):
            return obj.specifications.get("rating")

    def get_review_count(self, obj):
             return obj.specifications.get("review_count")
