from rest_framework import serializers
from .models import ServiceItem

class ServiceItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceItem
        fields = ['id', 'name', 'category', 'description', 'base_price', 'estimated_duration_mins', 'is_active']