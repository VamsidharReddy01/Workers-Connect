from django.contrib.auth.models import AbstractUser
from django.db import models

class User(AbstractUser):

    ROLE_CHOICES = (
        ('worker', 'Worker'),
        ('customer', 'Customer'),
        ('admin', 'Admin'),
    )

    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES,
        default='customer'
    )

    phone_number = models.CharField(
        max_length=15,
        unique=True,
        null=True,
        blank=True
    )

    location = models.CharField(
        max_length=255,
        null=True,
        blank=True
    )

    latitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )

    longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )

    location_permission_granted = models.BooleanField(default=False)

    LOCATION_SOURCE_CHOICES = (
        ('gps', 'GPS'),
        ('manual', 'Manual'),
    )

    location_source = models.CharField(
        max_length=10,
        choices=LOCATION_SOURCE_CHOICES,
        null=True,
        blank=True,
    )

    location_updated_at = models.DateTimeField(null=True, blank=True)

    profile_photo = models.ImageField(
        upload_to='profile_photos/%Y/%m/',
        null=True,
        blank=True
    )

    class Meta:
        indexes = [
            models.Index(fields=['latitude', 'longitude']),
        ]


class SupportTicket(models.Model):
    STATUS_OPEN = 'open'
    STATUS_IN_PROGRESS = 'in_progress'
    STATUS_RESOLVED = 'resolved'
    STATUS_CLOSED = 'closed'

    STATUS_CHOICES = (
        (STATUS_OPEN, 'Open'),
        (STATUS_IN_PROGRESS, 'In Progress'),
        (STATUS_RESOLVED, 'Resolved'),
        (STATUS_CLOSED, 'Closed'),
    )

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='support_tickets',
    )
    subject = models.CharField(max_length=150)
    message = models.TextField()
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_OPEN,
        db_index=True,
    )
    admin_note = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at', '-id']

    def __str__(self):
        return f"Ticket #{self.id} - {self.subject}"


class AuditLog(models.Model):
    admin = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='admin_audit_logs',
    )
    action = models.CharField(max_length=100, db_index=True)
    entity = models.CharField(max_length=50, db_index=True)
    entity_id = models.CharField(max_length=50, blank=True, default='')
    description = models.TextField(blank=True, default='')
    ip_address = models.CharField(max_length=50, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at', '-id']

    def __str__(self):
        admin_name = self.admin.username if self.admin else 'System'
        return f"[{self.created_at.strftime('%Y-%m-%d %H:%M')}] {admin_name} - {self.action} on {self.entity} #{self.entity_id}"

