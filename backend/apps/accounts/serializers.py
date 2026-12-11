from rest_framework import serializers
from django.contrib.auth import get_user_model

User = get_user_model()

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'password', 'role', 'phone', 'specialization']

    def validate(self, attrs):
        if attrs.get('role') == User.Role.TECHNICIAN and not attrs.get('specialization'):
            raise serializers.ValidationError({"specialization": "Specialization (e.g., AC, Electrical) is required for Technicians."})
        return attrs

    def create(self, validated_data):
        return User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password'],
            role=validated_data.get('role', User.Role.CUSTOMER),
            phone=validated_data.get('phone', ''),
            specialization=validated_data.get('specialization', '')
        )

class UserDetailSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role', 'phone', 'specialization']