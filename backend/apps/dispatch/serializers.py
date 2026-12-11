from datetime import datetime, timedelta, date
from rest_framework import serializers
from .models import ServiceTicket

class ServiceTicketSerializer(serializers.ModelSerializer):
    end_time = serializers.TimeField(read_only=True)
    service_name = serializers.CharField(source='service.name', read_only=True)
    service_price = serializers.DecimalField(source='service.base_price', max_digits=10, decimal_places=2, read_only=True)
    customer_email = serializers.CharField(source='customer.email', read_only=True)
    technician_name = serializers.CharField(source='technician.username', read_only=True, default=None)

    class Meta:
        model = ServiceTicket
        fields = [
            'id', 'service', 'service_name', 'service_price',
            'customer_email', 'technician', 'technician_name',
            'scheduled_date', 'start_time', 'end_time',
            'address', 'status', 'created_at'
        ]
        read_only_fields = ['technician', 'status', 'created_at']

    def validate(self, attrs):
        user = self.context['request'].user
        if user.role != 'CUSTOMER':
            raise serializers.ValidationError("Only customers can raise service requests.")

        scheduled_date = attrs['scheduled_date']
        start_time = attrs['start_time']
        service = attrs['service']

        if scheduled_date < date.today():
            raise serializers.ValidationError({"scheduled_date": "Cannot schedule service in the past."})

        # Auto-calculate end_time based on service duration
        start_dt = datetime.combine(scheduled_date, start_time)
        end_dt = start_dt + timedelta(minutes=service.estimated_duration_mins)
        attrs['end_time'] = end_dt.time()

        return attrs

    def create(self, validated_data):
        return ServiceTicket.objects.create(
            customer=self.context['request'].user,
            **validated_data
        )