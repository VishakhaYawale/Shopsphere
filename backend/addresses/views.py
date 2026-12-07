
from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Address
from .serializers import AddressSerializer


class AddressListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        addresses = Address.objects.filter(user=request.user)

        serializer = AddressSerializer(addresses, many=True)

        return Response({
            "total_addresses": addresses.count(),
            "addresses": serializer.data
        })

    @transaction.atomic
    def post(self, request):
        serializer = AddressSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        make_default = (
            serializer.validated_data.get("is_default", False)
            or not Address.objects.filter(user=request.user).exists()
        )

        if make_default:
            Address.objects.filter(user=request.user).update(
                is_default=False
            )

        address = serializer.save(
            user=request.user,
            is_default=make_default
        )

        return Response({
            "message": "Address added successfully.",
            "address": AddressSerializer(address).data
        }, status=status.HTTP_201_CREATED)


class AddressDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get_address(self, request, pk):
        return get_object_or_404(
            Address,
            id=pk,
            user=request.user
        )

    @transaction.atomic
    def patch(self, request, pk):
        address = self.get_address(request, pk)

        serializer = AddressSerializer(
            address,
            data=request.data,
            partial=True
        )

        serializer.is_valid(raise_exception=True)

        if serializer.validated_data.get("is_default") is True:
            Address.objects.filter(user=request.user).update(
                is_default=False
            )

        updated_address = serializer.save()

        return Response({
            "message": "Address updated successfully.",
            "address": AddressSerializer(updated_address).data
        })

    def put(self, request, pk):
        address = self.get_address(request, pk)

        serializer = AddressSerializer(
            address,
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            if serializer.validated_data.get("is_default", False):
                Address.objects.filter(user=request.user).update(
                    is_default=False
                )

            updated_address = serializer.save(
                user=request.user
            )

        return Response({
            "message": "Address updated successfully.",
            "address": AddressSerializer(updated_address).data
        })

    @transaction.atomic
    def delete(self, request, pk):
        address = self.get_address(request, pk)
        was_default = address.is_default

        address.delete()

        # If the deleted address was default,
        # make the next available address default.
        if was_default:
            next_address = Address.objects.filter(
                user=request.user
            ).first()

            if next_address:
                next_address.is_default = True
                next_address.save(update_fields=["is_default"])

        return Response({
            "message": "Address deleted successfully."
        }, status=status.HTTP_200_OK)
