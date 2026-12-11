export type UserRole = 'customer' | 'worker' | 'admin';

export type User = {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  phone_number?: string | null;
  location?: string | null;
  latitude?: string | null;
  longitude?: string | null;
  location_permission_granted?: boolean;
  location_updated_at?: string | null;
  location_source?: string | null;
  profile_photo_url?: string | null;
  is_active?: boolean;
  is_staff?: boolean;
  is_superuser?: boolean;
  date_joined?: string;
  last_login?: string | null;
};

export type AuthResponse = {
  access: string;
  refresh: string;
  user: User;
};

export type SupportTicket = {
  id: number;
  subject: string;
  message: string;
  status: string;
  status_display: string;
  admin_note: string;
  created_at: string;
  updated_at: string;
};

export type SignupPayload = {
  username: string;
  email: string;
  password: string;
  role: Exclude<UserRole, 'admin'>;
  category?: string;
  phone_number?: string;
  location?: string;
  latitude?: number | string | null;
  longitude?: number | string | null;
  location_permission_granted?: boolean;
  location_source?: string;
  email_otp: string;
};

export type CategorySummary = {
  category: string;
  worker_count: number;
  online_worker_count: number;
};

export type WorkerImage = {
  id: number;
  image_url: string | null;
  caption: string;
  sort_order: number;
  created_at: string;
};

export type WorkerProfile = {
  id: number;
  user: User;
  name?: string;
  category: string;
  price: string;
  bio: string;
  is_online: boolean;
  rating: number;
  total_reviews: number;
  experience_years: number;
  cover_image_url: string | null;
  work_images: WorkerImage[];
  latitude?: number | string | null;
  longitude?: number | string | null;
  location_name?: string | null;
  distance_km?: number | null;
};

export type BookingStatus =
  | 'requested'
  | 'accepted'
  | 'declined'
  | 'on_the_way'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type Booking = {
  id: number;
  customer: User;
  worker: WorkerProfile;
  service_category: string;
  description: string;
  address: string;
  service_latitude?: string | null;
  service_longitude?: string | null;
  location_permission_granted?: boolean;
  service_location_source?: 'saved' | 'gps' | 'manual' | null;
  scheduled_at: string;
  total_amount: string;
  status: BookingStatus;
  status_display: string;
  has_review: boolean;
  review?: { id: number; rating: number; feedback?: string; created_at?: string } | null;
  conversation_id: number | null;
  created_at: string;
  updated_at: string;
};

export type WorkerMetrics = {
  pending_requests: number;
  active_jobs: number;
  completed_jobs: number;
  total_earnings: string;
};

export type WorkerDashboardSummary = {
  profile: WorkerProfile;
  metrics: WorkerMetrics;
};

export type Message = {
  id: number;
  sender: User;
  text: string;
  created_at: string;
  is_read: boolean;
};

export type Conversation = {
  id: number;
  booking: Booking;
  last_message: Message | null;
  unread_count: number;
  other_party_name: string;
  created_at: string;
  updated_at: string;
};

export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type AdminDashboardData = {
  kpis: {
    total_users: number;
    total_customers: number;
    total_workers: number;
    active_requests: number;
    completed_requests: number;
    cancelled_requests: number;
    active_tickets: number;
    total_jobs: number;
  };
  metrics: {
    requests_today: number;
    requests_this_week: number;
    requests_this_month: number;
    completion_rate: number;
    avg_acceptance_time_minutes: number;
    avg_completion_time_minutes: number;
    available_workers: number;
    busy_workers: number;
    offline_workers: number;
  };
  recent_requests: Booking[];
};

export type AdminWorkerMarker = {
  id: number;
  user_id: number;
  name: string;
  category: string;
  price: string;
  rating: number;
  latitude: number;
  longitude: number;
  location_name: string;
  availability: 'available' | 'busy' | 'offline';
  is_online: boolean;
  phone_number: string;
  current_job?: {
    id: number;
    service_category: string;
    status: BookingStatus;
    status_display: string;
    customer_name: string;
    address: string;
    service_latitude?: number | null;
    service_longitude?: number | null;
  } | null;
};

export type AdminActiveRequestMarker = {
  id: number;
  service_category: string;
  customer_name: string;
  address: string;
  latitude: number;
  longitude: number;
  status: BookingStatus;
  status_display: string;
};

export type AdminTrackingData = {
  workers: AdminWorkerMarker[];
  active_requests: AdminActiveRequestMarker[];
  counts: {
    total: number;
    available: number;
    busy: number;
    offline: number;
  };
};

export type AuditLogItem = {
  id: number;
  admin: number | null;
  admin_username: string;
  admin_email: string;
  action: string;
  entity: string;
  entity_id: string;
  description: string;
  ip_address: string;
  created_at: string;
};

export type AdminCategoryStat = {
  category: string;
  count: number;
  completed: number;
  completion_rate: number;
  revenue: string;
};

export type AdminDailyTrend = {
  label: string;
  total: number;
  completed: number;
  cancelled: number;
};

export type AdminAnalyticsData = {
  range: string;
  requests: {
    total: number;
    completed: number;
    cancelled: number;
    active: number;
    completion_rate: number;
    daily_trend: AdminDailyTrend[];
  };
  workers: {
    total: number;
    active: number;
    available: number;
    jobs_completed: number;
    jobs_cancelled: number;
    avg_rating: number;
  };
  users: {
    total: number;
    new: number;
    active: number;
    requests_per_user: number;
  };
  categories: AdminCategoryStat[];
};

export type AdminTimingRecord = {
  id: number;
  service_category: string;
  customer_name: string;
  worker_name: string;
  status: BookingStatus;
  status_display: string;
  created_at: string;
  completed_at: string;
  acceptance_minutes: number;
  completion_minutes: number;
  sla_met: boolean;
};

export type AdminPerformanceData = {
  summary: {
    avg_acceptance_time_minutes: number;
    avg_completion_time_minutes: number;
    delayed_requests_count: number;
    long_running_jobs_count: number;
    overall_sla_compliance_rate: number;
  };
  timing_records: AdminTimingRecord[];
  delayed_requests: Booking[];
  long_running_jobs: Booking[];
};

export type AdminSearchResult = {
  type: 'user' | 'worker' | 'request' | 'ticket';
  id: number;
  title: string;
  subtitle: string;
  link: string;
};

