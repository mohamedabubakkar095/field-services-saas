from django.urls import path
from .views import TicketListCreateView, AssignTechnicianView, TicketStatusTransitionView, OperationsAnalyticsView

urlpatterns = [
    path('tickets/', TicketListCreateView.as_view(), name='ticket-list-create'),
    path('tickets/<int:pk>/assign/', AssignTechnicianView.as_view(), name='assign-technician'),
    path('tickets/<int:pk>/status/', TicketStatusTransitionView.as_view(), name='ticket-status'),
    path('analytics/', OperationsAnalyticsView.as_view(), name='operations-analytics'),
]