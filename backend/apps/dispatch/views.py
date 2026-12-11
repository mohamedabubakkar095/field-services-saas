from django.db import transaction
from django.db.models import Count, Sum, Q
from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import ServiceTicket
from .serializers import ServiceTicketSerializer

User = get_user_model()

class TicketListCreateView(generics.ListCreateAPIView):
    serializer_class = ServiceTicketSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        base_qs = ServiceTicket.objects.select_related('service', 'customer', 'technician')
        if user.role == 'MANAGER':
            return base_qs.all()
        elif user.role == 'TECHNICIAN':
            return base_qs.filter(technician=user)
        return base_qs.filter(customer=user)

class AssignTechnicianView(APIView):
    """Operations Manager assigns a conflict-free Technician to a REQUESTED ticket"""
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, pk):
        if request.user.role != 'MANAGER':
            return Response({"detail": "Only Operations Managers can assign technicians."}, status=status.HTTP_403_FORBIDDEN)

        technician_id = request.data.get('technician_id')
        if not technician_id:
            return Response({"detail": "technician_id is required."}, status=status.HTTP_400_BAD_REQUEST)

        technician = get_object_or_404(User, pk=technician_id, role='TECHNICIAN')

        with transaction.atomic():
            # Lock the ticket row to prevent concurrent dispatch race conditions
            ticket = get_object_or_404(ServiceTicket.objects.select_for_update(), pk=pk)

            if ticket.status not in [ServiceTicket.Status.REQUESTED, ServiceTicket.Status.ASSIGNED]:
                return Response(
                    {"detail": f"Cannot assign technician when ticket status is {ticket.status}."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Check Technician Time-Slot Conflict
            conflict_exists = ServiceTicket.objects.filter(
                technician=technician,
                scheduled_date=ticket.scheduled_date,
                status__in=[ServiceTicket.Status.ASSIGNED, ServiceTicket.Status.IN_PROGRESS],
                start_time__lt=ticket.end_time,
                end_time__gt=ticket.start_time
            ).exclude(id=ticket.id).exists()

            if conflict_exists:
                return Response(
                    {"detail": f"Technician {technician.username} is already booked in this time slot ({ticket.start_time} - {ticket.end_time})."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            ticket.technician = technician
            ticket.status = ServiceTicket.Status.ASSIGNED
            ticket.save()

        return Response(ServiceTicketSerializer(ticket).data)

class TicketStatusTransitionView(APIView):
    """Finite State Machine for Field Technicians and Customers"""
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, pk):
        ticket = get_object_or_404(ServiceTicket, pk=pk)
        user = request.user
        new_status = request.data.get('status')

        if user.role == 'CUSTOMER':
            if ticket.customer != user or new_status != ServiceTicket.Status.CANCELLED or ticket.status != ServiceTicket.Status.REQUESTED:
                return Response({"detail": "Customers can only cancel REQUESTED tickets."}, status=status.HTTP_400_BAD_REQUEST)

        elif user.role == 'TECHNICIAN':
            if ticket.technician != user:
                return Response({"detail": "This ticket is not assigned to you."}, status=status.HTTP_403_FORBIDDEN)
            allowed = {
                ServiceTicket.Status.ASSIGNED: [ServiceTicket.Status.IN_PROGRESS],
                ServiceTicket.Status.IN_PROGRESS: [ServiceTicket.Status.COMPLETED],
            }
            if new_status not in allowed.get(ticket.status, []):
                return Response(
                    {"detail": f"Invalid transition from {ticket.status} to {new_status}."},
                    status=status.HTTP_400_BAD_REQUEST
                )
        else:
            return Response({"detail": "Unauthorized role for status update."}, status=status.HTTP_403_FORBIDDEN)

        ticket.status = new_status
        ticket.save()
        return Response({"id": ticket.id, "status": ticket.status})

class OperationsAnalyticsView(APIView):
    """Single-query ORM Aggregation & Annotation for Manager Dashboard"""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role != 'MANAGER':
            return Response({"detail": "Manager access required."}, status=status.HTTP_403_FORBIDDEN)

        summary = ServiceTicket.objects.aggregate(
            total_tickets=Count('id'),
            requested=Count('id', filter=Q(status=ServiceTicket.Status.REQUESTED)),
            assigned=Count('id', filter=Q(status=ServiceTicket.Status.ASSIGNED)),
            in_progress=Count('id', filter=Q(status=ServiceTicket.Status.IN_PROGRESS)),
            completed=Count('id', filter=Q(status=ServiceTicket.Status.COMPLETED)),
            total_revenue=Sum('service__base_price', filter=Q(status=ServiceTicket.Status.COMPLETED)),
        )

        tech_performance = (
            User.objects.filter(role='TECHNICIAN')
            .annotate(
                completed_jobs=Count('assigned_tickets', filter=Q(assigned_tickets__status=ServiceTicket.Status.COMPLETED)),
                active_jobs=Count('assigned_tickets', filter=Q(assigned_tickets__status__in=['ASSIGNED', 'IN_PROGRESS']))
            )
            .values('id', 'username', 'specialization', 'completed_jobs', 'active_jobs')
        )

        return Response({
            "summary": summary,
            "technician_performance": list(tech_performance)
        })