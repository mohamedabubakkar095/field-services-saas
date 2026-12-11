from rest_framework import viewsets
from .models import ServiceItem
from .serializers import ServiceItemSerializer
from .permissions import IsManagerOrReadOnly

class ServiceItemViewSet(viewsets.ModelViewSet):
    queryset = ServiceItem.objects.filter(is_active=True).order_by('id')
    serializer_class = ServiceItemSerializer
    permission_classes = [IsManagerOrReadOnly]
    filterset_fields = ['category']
    search_fields = ['name', 'description', 'category']