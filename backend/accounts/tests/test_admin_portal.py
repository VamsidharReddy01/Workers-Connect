from decimal import Decimal
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework import status
from accounts.models import AuditLog, SupportTicket, User
from workers.models import Booking, WorkerProfile


class AdminPortalTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # Create Superuser / Admin
        self.admin = User.objects.create_superuser(
            username='superadmin',
            email='admin@workersbridge.com',
            password='AdminPassword123!',
        )
        self.admin.role = 'admin'
        self.admin.save()

        # Create Customer
        self.customer = User.objects.create_user(
            username='test_customer',
            email='customer@example.com',
            password='CustomerPassword123!',
            role='customer',
            phone_number='9876543210',
            location='Madhapur, Hyderabad',
            latitude=Decimal('17.448600'),
            longitude=Decimal('78.390800'),
        )

        # Create Worker
        self.worker_user = User.objects.create_user(
            username='test_worker',
            email='worker@example.com',
            password='WorkerPassword123!',
            role='worker',
            phone_number='9876543211',
            location='Hitec City, Hyderabad',
            latitude=Decimal('17.443500'),
            longitude=Decimal('78.377200'),
        )
        self.worker_profile = WorkerProfile.objects.create(
            user=self.worker_user,
            category='Electrician',
            price=Decimal('45.00'),
            bio='Expert electrician with 5 years experience.',
            is_online=True,
            rating=4.9,
            total_reviews=15,
            experience_years=5,
        )

        # Create Booking
        self.booking = Booking.objects.create(
            customer=self.customer,
            worker=self.worker_profile,
            service_category='Electrician',
            description='Fix wiring in kitchen',
            address='Madhapur, Hyderabad',
            service_latitude=Decimal('17.448600'),
            service_longitude=Decimal('78.390800'),
            scheduled_at=timezone.now(),
            total_amount=Decimal('45.00'),
            status=Booking.STATUS_REQUESTED,
        )

        # Create Support Ticket
        self.ticket = SupportTicket.objects.create(
            user=self.customer,
            subject='Need assistance with booking',
            message='My booking request was pending for a while.',
            status=SupportTicket.STATUS_OPEN,
        )

    def test_admin_login_success(self):
        response = self.client.post(
            '/api/admin/auth/login/',
            {'username': 'superadmin', 'password': 'AdminPassword123!'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)
        self.assertEqual(response.data['user']['username'], 'superadmin')

        # Check AuditLog
        self.assertTrue(AuditLog.objects.filter(action='ADMIN_LOGIN').exists())

    def test_admin_login_rejected_for_normal_customer(self):
        response = self.client.post(
            '/api/admin/auth/login/',
            {'username': 'customer@example.com', 'password': 'CustomerPassword123!'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_login_rejected_for_worker(self):
        response = self.client.post(
            '/api/admin/auth/login/',
            {'username': 'worker@example.com', 'password': 'WorkerPassword123!'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_protected_routes_reject_unauthenticated(self):
        response = self.client.get('/api/admin/dashboard/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_protected_routes_reject_normal_users(self):
        self.client.force_authenticate(user=self.customer)
        response = self.client.get('/api/admin/dashboard/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_dashboard_summary(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.get('/api/admin/dashboard/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('kpis', response.data)
        self.assertIn('metrics', response.data)
        self.assertEqual(response.data['kpis']['total_workers'], 1)
        self.assertEqual(response.data['kpis']['total_jobs'], 1)
        self.assertEqual(response.data['kpis']['active_requests'], 1)

    def test_admin_user_management(self):
        self.client.force_authenticate(user=self.admin)
        # List users
        response = self.client.get('/api/admin/users/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(response.data['list']), 3)

        # User detail
        response = self.client.get(f'/api/admin/users/{self.customer.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['user']['username'], 'test_customer')
        self.assertIn('bookings', response.data)
        self.assertIn('tickets', response.data)

        # Toggle Active
        response = self.client.patch(f'/api/admin/users/{self.customer.id}/toggle-active/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.customer.refresh_from_db()
        self.assertFalse(self.customer.is_active)
        self.assertTrue(AuditLog.objects.filter(action='DEACTIVATE_USER').exists())

    def test_admin_worker_management(self):
        self.client.force_authenticate(user=self.admin)
        # List workers
        response = self.client.get('/api/admin/workers/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(response.data['list']), 1)

        # Worker detail
        response = self.client.get(f'/api/admin/workers/{self.worker_profile.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['profile']['category'], 'Electrician')

        # Toggle Online
        response = self.client.patch(
            f'/api/admin/workers/{self.worker_profile.id}/toggle-active/',
            {'type': 'online'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.worker_profile.refresh_from_db()
        self.assertFalse(self.worker_profile.is_online)

    def test_admin_request_management(self):
        self.client.force_authenticate(user=self.admin)
        # List requests
        response = self.client.get('/api/admin/requests/?status=all')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(response.data['list']), 1)

        # Request detail
        response = self.client.get(f'/api/admin/requests/{self.booking.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['service_category'], 'Electrician')

        # Status Update
        response = self.client.patch(
            f'/api/admin/requests/{self.booking.id}/status/',
            {'status': 'accepted', 'reason': 'Admin auto-dispatch'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.booking.refresh_from_db()
        self.assertEqual(self.booking.status, 'accepted')
        self.assertTrue(AuditLog.objects.filter(action='UPDATE_REQUEST_STATUS').exists())

    def test_admin_tracking(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.get('/api/admin/tracking/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('workers', response.data)
        self.assertIn('counts', response.data)
        self.assertEqual(len(response.data['workers']), 1)

    def test_admin_ticket_management(self):
        self.client.force_authenticate(user=self.admin)
        # List tickets
        response = self.client.get('/api/admin/tickets/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['list']), 1)

        # Update Ticket
        response = self.client.patch(
            f'/api/admin/tickets/{self.ticket.id}/update/',
            {'status': 'resolved', 'admin_note': 'Assisted customer with direct call.'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.ticket.refresh_from_db()
        self.assertEqual(self.ticket.status, 'resolved')
        self.assertEqual(self.ticket.admin_note, 'Assisted customer with direct call.')

    def test_admin_analytics_and_performance(self):
        self.client.force_authenticate(user=self.admin)
        # Analytics
        response = self.client.get('/api/admin/analytics/?range=30d')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('requests', response.data)
        self.assertIn('categories', response.data)

        # Performance
        response = self.client.get('/api/admin/performance/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('summary', response.data)
        self.assertIn('timing_records', response.data)

    def test_admin_audit_logs_and_global_search(self):
        self.client.force_authenticate(user=self.admin)
        # Global search
        response = self.client.get('/api/admin/search/?q=kitchen')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(response.data['results']), 1)

        # Audit logs list
        response = self.client.get('/api/admin/activity-logs/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('list', response.data)
