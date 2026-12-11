from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.utils import timezone
from .models import AuditLog, SupportTicket
from workers.models import Booking, BookingReview, WorkerProfile, WorkerWorkImage

User = get_user_model()


def _absolute_media_url(obj, request):
    if not obj:
        return None
    if request is not None:
        return request.build_absolute_uri(obj.url)
    return obj.url


class AuditLogSerializer(serializers.ModelSerializer):
    admin_username = serializers.CharField(source='admin.username', read_only=True, default='System')
    admin_email = serializers.CharField(source='admin.email', read_only=True, default='')

    class Meta:
        model = AuditLog
        fields = [
            'id',
            'admin',
            'admin_username',
            'admin_email',
            'action',
            'entity',
            'entity_id',
            'description',
            'ip_address',
            'created_at',
        ]
        read_only_fields = fields


class AdminUserSummarySerializer(serializers.ModelSerializer):
    profile_photo_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'role',
            'phone_number',
            'location',
            'latitude',
            'longitude',
            'is_active',
            'is_staff',
            'is_superuser',
            'date_joined',
            'last_login',
            'profile_photo_url',
        ]
        read_only_fields = fields

    def get_profile_photo_url(self, obj):
        if not obj.profile_photo:
            return None
        return _absolute_media_url(obj.profile_photo, self.context.get('request'))


class AdminWorkerWorkImageSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = WorkerWorkImage
        fields = ['id', 'image_url', 'caption', 'sort_order', 'created_at']

    def get_image_url(self, obj):
        return _absolute_media_url(obj.image, self.context.get('request'))


class AdminWorkerProfileSerializer(serializers.ModelSerializer):
    user = AdminUserSummarySerializer(read_only=True)
    work_images = AdminWorkerWorkImageSerializer(many=True, read_only=True)
    latitude = serializers.SerializerMethodField()
    longitude = serializers.SerializerMethodField()
    location_name = serializers.SerializerMethodField()
    current_job = serializers.SerializerMethodField()
    completed_jobs_count = serializers.SerializerMethodField()
    cancelled_jobs_count = serializers.SerializerMethodField()
    total_earnings = serializers.SerializerMethodField()

    class Meta:
        model = WorkerProfile
        fields = [
            'id',
            'user',
            'category',
            'price',
            'bio',
            'is_online',
            'rating',
            'total_reviews',
            'experience_years',
            'work_images',
            'latitude',
            'longitude',
            'location_name',
            'current_job',
            'completed_jobs_count',
            'cancelled_jobs_count',
            'total_earnings',
        ]

    def get_latitude(self, obj):
        return float(obj.user.latitude) if obj.user.latitude is not None else None

    def get_longitude(self, obj):
        return float(obj.user.longitude) if obj.user.longitude is not None else None

    def get_location_name(self, obj):
        return obj.user.location or ''

    def get_current_job(self, obj):
        active_booking = obj.bookings.filter(
            status__in=[
                Booking.STATUS_ACCEPTED,
                Booking.STATUS_ON_THE_WAY,
                Booking.STATUS_IN_PROGRESS,
            ]
        ).order_by('-updated_at').first()
        if not active_booking:
            return None
        return {
            'id': active_booking.id,
            'service_category': active_booking.service_category,
            'status': active_booking.status,
            'status_display': active_booking.get_status_display(),
            'customer_name': active_booking.customer.username,
            'address': active_booking.address,
            'scheduled_at': active_booking.scheduled_at,
        }

    def get_completed_jobs_count(self, obj):
        return obj.bookings.filter(status=Booking.STATUS_COMPLETED).count()

    def get_cancelled_jobs_count(self, obj):
        return obj.bookings.filter(status=Booking.STATUS_CANCELLED).count()

    def get_total_earnings(self, obj):
        from django.db.models import Sum
        total = obj.bookings.filter(status=Booking.STATUS_COMPLETED).aggregate(
            total=Sum('total_amount')
        )['total']
        return str(total or '0.00')


class AdminBookingReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = BookingReview
        fields = ['id', 'rating', 'feedback', 'created_at']


class AdminBookingSerializer(serializers.ModelSerializer):
    customer = AdminUserSummarySerializer(read_only=True)
    worker = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    review = AdminBookingReviewSerializer(read_only=True)
    conversation_id = serializers.SerializerMethodField()
    related_ticket = serializers.SerializerMethodField()
    acceptance_time_minutes = serializers.SerializerMethodField()
    completion_time_minutes = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = [
            'id',
            'customer',
            'worker',
            'service_category',
            'description',
            'address',
            'service_latitude',
            'service_longitude',
            'location_permission_granted',
            'service_location_source',
            'scheduled_at',
            'total_amount',
            'status',
            'status_display',
            'review',
            'conversation_id',
            'related_ticket',
            'acceptance_time_minutes',
            'completion_time_minutes',
            'created_at',
            'updated_at',
        ]

    def get_worker(self, obj):
        if not obj.worker:
            return None
        user = getattr(obj.worker, 'user', None)
        user_data = {
            'id': user.id if user else None,
            'username': user.username if user else 'Unknown',
            'email': user.email if user else '',
            'phone_number': getattr(user, 'phone_number', '') or '',
            'location': getattr(user, 'location', '') or '',
            'latitude': float(user.latitude) if user and user.latitude is not None else None,
            'longitude': float(user.longitude) if user and user.longitude is not None else None,
        }
        return {
            'id': obj.worker.id,
            'user_id': user.id if user else None,
            'user': user_data,
            'username': user.username if user else 'Unknown',
            'email': user.email if user else '',
            'phone_number': getattr(user, 'phone_number', '') or '',
            'category': obj.worker.category,
            'price': str(obj.worker.price),
            'rating': obj.worker.rating,
            'is_online': obj.worker.is_online,
            'location': user.location if user else '',
            'latitude': float(user.latitude) if user and user.latitude is not None else None,
            'longitude': float(user.longitude) if user and user.longitude is not None else None,
        }

    def get_conversation_id(self, obj):
        if hasattr(obj, 'conversation') and obj.conversation:
            return obj.conversation.id
        return None

    def get_related_ticket(self, obj):
        # Find any support ticket associated with the customer mentioning this booking or created around same time
        ticket = SupportTicket.objects.filter(
            user=obj.customer
        ).order_by('-created_at').first()
        if ticket:
            return {
                'id': ticket.id,
                'subject': ticket.subject,
                'status': ticket.status,
                'status_display': ticket.get_status_display(),
            }
        return None

    def get_acceptance_time_minutes(self, obj):
        if obj.status in [
            Booking.STATUS_ACCEPTED,
            Booking.STATUS_ON_THE_WAY,
            Booking.STATUS_IN_PROGRESS,
            Booking.STATUS_COMPLETED,
        ]:
            diff = (obj.updated_at - obj.created_at).total_seconds() / 60.0
            return max(1, round(diff, 1))
        return None

    def get_completion_time_minutes(self, obj):
        if obj.status == Booking.STATUS_COMPLETED:
            diff = (obj.updated_at - obj.created_at).total_seconds() / 60.0
            return max(1, round(diff, 1))
        return None


class AdminSupportTicketSerializer(serializers.ModelSerializer):
    user = AdminUserSummarySerializer(read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    related_booking = serializers.SerializerMethodField()

    class Meta:
        model = SupportTicket
        fields = [
            'id',
            'user',
            'subject',
            'message',
            'status',
            'status_display',
            'admin_note',
            'related_booking',
            'created_at',
            'updated_at',
        ]

    def get_related_booking(self, obj):
        # Look for recent customer or worker booking
        booking = None
        if obj.user.role == 'worker':
            if hasattr(obj.user, 'worker_profile'):
                booking = obj.user.worker_profile.bookings.order_by('-created_at').first()
        else:
            booking = obj.user.customer_bookings.order_by('-created_at').first()

        if not booking:
            return None

        return {
            'id': booking.id,
            'service_category': booking.service_category,
            'status': booking.status,
            'status_display': booking.get_status_display(),
            'scheduled_at': booking.scheduled_at,
            'other_party_name': booking.worker.user.username if obj.user.role != 'worker' else booking.customer.username,
        }
