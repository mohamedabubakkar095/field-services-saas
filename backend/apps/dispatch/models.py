from django.db import models
from django.conf import settings
from apps.operations.models import ServiceItem

class ServiceTicket(models.Model):
    class Status(models.TextChoices):
        REQUESTED = 'REQUESTED', 'Requested'
        ASSIGNED = 'ASSIGNED', 'Assigned'
        IN_PROGRESS = 'IN_PROGRESS', 'In Progress'
        COMPLETED = 'COMPLETED', 'Completed'
        CANCELLED = 'CANCELLED', 'Cancelled'

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='customer_tickets'
    )
    technician = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_tickets'
    )
    service = models.ForeignKey(ServiceItem, on_delete=models.PROTECT)
    scheduled_date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    address = models.TextField()
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.REQUESTED)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-scheduled_date', '-start_time']
        indexes = [
            models.Index(fields=['technician', 'scheduled_date', 'start_time', 'end_time']),
        ]

    def __str__(self):
        return f"Ticket #{self.id} - {self.service.name} ({self.status})"