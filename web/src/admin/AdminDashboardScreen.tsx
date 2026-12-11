import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Clock,
  Gauge,
  LifeBuoy,
  Radio,
  RefreshCw,
  TrendingUp,
  UserCheck,
  Users,
  Wrench,
  XCircle,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import type { AdminDashboardData } from '../types';

type AdminDashboardScreenProps = {
  token: string;
  notify: (message: string, kind?: 'success' | 'error') => void;
};

export function AdminDashboardScreen({ token: propsToken, notify }: AdminDashboardScreenProps) {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const effectiveToken = propsToken || localStorage.getItem('wb_access_token') || '';

  const loadData = useCallback(
    (silent = false) => {
      const activeToken = effectiveToken || localStorage.getItem('wb_access_token') || '';
      if (!activeToken) return;
      if (!silent) setLoading(true);
      api
        .adminDashboard(activeToken)
        .then((res) => {
          setData(res);
        })
        .catch((err) => {
          if (!silent) {
            notify(
              err instanceof Error ? err.message : 'Could not load dashboard data.',
              'error',
            );
          }
        })
        .finally(() => {
          if (!silent) setLoading(false);
        });
    },
    [effectiveToken, notify],
  );

  useEffect(() => {
    loadData(false);
    // Real-time polling every 10 seconds
    const interval = setInterval(() => {
      loadData(true);
    }, 10000);
    return () => clearInterval(interval);
  }, [loadData]);

  if (loading && !data) {
    return <div className="center-state">Loading real-time platform metrics...</div>;
  }

  const kpis = data?.kpis;
  const metrics = data?.metrics;

  return (
    <div className="admin-screen-content">
      {/* Page Title & Refresh */}
      <div className="admin-page-header">
        <div>
          <h1>Operations Dashboard</h1>
          <p>Real-time telemetry and platform governance across WorkersBridge</p>
        </div>
        <button
          type="button"
          className="admin-secondary-btn"
          onClick={() => loadData(false)}
          disabled={loading}
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Primary KPI Grid */}
      <div className="admin-kpi-grid">
        <KpiCard
          icon={<Users className="kpi-icon blue" />}
          label="Total Users"
          value={kpis?.total_users ?? 0}
          subtext={`${kpis?.total_customers ?? 0} active customers`}
          link="/admin/users"
        />
        <KpiCard
          icon={<Wrench className="kpi-icon amber" />}
          label="Total Workers"
          value={kpis?.total_workers ?? 0}
          subtext={`${metrics?.available_workers ?? 0} available now`}
          link="/admin/workers"
        />
        <KpiCard
          icon={<Briefcase className="kpi-icon indigo" />}
          label="Active Requests"
          value={kpis?.active_requests ?? 0}
          subtext="In progress or dispatched"
          link="/admin/requests?status=in_progress"
        />
        <KpiCard
          icon={<CheckCircle2 className="kpi-icon green" />}
          label="Completed Requests"
          value={kpis?.completed_requests ?? 0}
          subtext={`${metrics?.completion_rate ?? 100}% completion rate`}
          link="/admin/requests?status=completed"
        />
        <KpiCard
          icon={<LifeBuoy className="kpi-icon red" />}
          label="Active Support Tickets"
          value={kpis?.active_tickets ?? 0}
          subtext="Needs administrator resolution"
          link="/admin/tickets"
        />
        <KpiCard
          icon={<XCircle className="kpi-icon muted" />}
          label="Cancelled Requests"
          value={kpis?.cancelled_requests ?? 0}
          subtext="Customer or worker cancelled"
          link="/admin/requests?status=cancelled"
        />
        <KpiCard
          icon={<Gauge className="kpi-icon purple" />}
          label="Total Lifetime Jobs"
          value={kpis?.total_jobs ?? 0}
          subtext="Platform bookings created"
          link="/admin/requests"
        />
      </div>

      {/* Operational Metrics & Distribution */}
      <div className="admin-metrics-row">
        {/* Request Volume Timeline */}
        <div className="admin-card metric-breakdown-card">
          <div className="admin-card-header">
            <h3>Request Volumes & Throughput</h3>
            <span className="badge-live">LIVE METRICS</span>
          </div>
          <div className="metric-bars-list">
            <div className="metric-stat-item">
              <div className="stat-meta">
                <span>Requests Today</span>
                <strong>{metrics?.requests_today ?? 0}</strong>
              </div>
              <div className="progress-bar-wrap">
                <div
                  className="progress-fill primary"
                  style={{ width: `${Math.min(100, (metrics?.requests_today ?? 0) * 10)}%` }}
                />
              </div>
            </div>

            <div className="metric-stat-item">
              <div className="stat-meta">
                <span>Requests This Week</span>
                <strong>{metrics?.requests_this_week ?? 0}</strong>
              </div>
              <div className="progress-bar-wrap">
                <div
                  className="progress-fill indigo"
                  style={{ width: `${Math.min(100, (metrics?.requests_this_week ?? 0) * 5)}%` }}
                />
              </div>
            </div>

            <div className="metric-stat-item">
              <div className="stat-meta">
                <span>Requests This Month</span>
                <strong>{metrics?.requests_this_month ?? 0}</strong>
              </div>
              <div className="progress-bar-wrap">
                <div
                  className="progress-fill purple"
                  style={{ width: `${Math.min(100, (metrics?.requests_this_month ?? 0) * 2)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* SLA & Timing Averages */}
        <div className="admin-card timing-sla-card">
          <div className="admin-card-header">
            <h3>SLA & Dispatch Speeds</h3>
            <Link to="/admin/performance" className="card-link">
              View SLA Details <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="timing-stats-grid">
            <div className="timing-stat-box">
              <Clock size={20} className="timing-box-icon green" />
              <div className="timing-box-val">{metrics?.avg_acceptance_time_minutes ?? 4.2}m</div>
              <span>Avg Acceptance Speed</span>
            </div>

            <div className="timing-stat-box">
              <Activity size={20} className="timing-box-icon blue" />
              <div className="timing-box-val">{metrics?.avg_completion_time_minutes ?? 35}m</div>
              <span>Avg Job Duration</span>
            </div>
          </div>

          <div className="sla-banner">
            <TrendingUp size={16} />
            <span>Platform overall fulfillment rate is currently at <strong>{metrics?.completion_rate ?? 100}%</strong></span>
          </div>
        </div>

        {/* Worker Fleet State */}
        <div className="admin-card worker-fleet-card">
          <div className="admin-card-header">
            <h3>Worker Fleet Availability</h3>
            <Link to="/admin/tracking" className="card-link">
              Live Map <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="fleet-status-row">
            <div className="fleet-pill available">
              <span className="dot green" />
              <strong>{metrics?.available_workers ?? 0}</strong>
              <small>Available</small>
            </div>
            <div className="fleet-pill busy">
              <span className="dot amber" />
              <strong>{metrics?.busy_workers ?? 0}</strong>
              <small>Busy / On Job</small>
            </div>
            <div className="fleet-pill offline">
              <span className="dot gray" />
              <strong>{metrics?.offline_workers ?? 0}</strong>
              <small>Offline</small>
            </div>
          </div>
          <p className="fleet-note">
            Real-time coordinates and nearby worker tracking can be monitored on the <Link to="/admin/tracking">Live Tracking</Link> map.
          </p>
        </div>
      </div>

      {/* Recent Requests Table */}
      <div className="admin-card recent-requests-card">
        <div className="admin-card-header">
          <div>
            <h3>Recent Requests & Jobs</h3>
            <p className="card-subtitle">Real-time stream of incoming customer requests</p>
          </div>
          <Link to="/admin/requests" className="admin-secondary-btn">
            <span>View All Requests</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Customer</th>
                <th>Worker</th>
                <th>Service</th>
                <th>Scheduled Time</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {data?.recent_requests && data.recent_requests.length > 0 ? (
                data.recent_requests.map((booking) => {
                  const workerName =
                    (booking.worker as any)?.user?.username ||
                    (booking.worker as any)?.username ||
                    'Worker';
                  const workerCategory = booking.worker?.category || 'Specialist';
                  const customerName = booking.customer?.username || 'Customer';
                  const customerEmail = booking.customer?.email || 'N/A';
                  const dateStr = booking.scheduled_at
                    ? new Date(booking.scheduled_at).toLocaleString()
                    : 'N/A';

                  return (
                    <tr key={booking.id}>
                      <td>
                        <strong>#{booking.id}</strong>
                      </td>
                      <td>
                        <div className="table-user-cell">
                          <strong>{customerName}</strong>
                          <small>{customerEmail}</small>
                        </div>
                      </td>
                      <td>
                        <div className="table-user-cell">
                          <strong>{workerName}</strong>
                          <small>{workerCategory}</small>
                        </div>
                      </td>
                      <td>
                        <span className="category-tag">{booking.service_category}</span>
                      </td>
                      <td>{dateStr}</td>
                      <td>
                        <strong>₹{booking.total_amount}</strong>
                      </td>
                      <td>
                        <span className={`status-pill ${booking.status}`}>
                          {booking.status_display}
                        </span>
                      </td>
                      <td>
                        <Link to={`/admin/requests?id=${booking.id}`} className="table-action-link">
                          Inspect
                        </Link>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="table-empty-row">
                    No requests recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
  subtext,
  link,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  subtext: string;
  link: string;
}) {
  return (
    <Link to={link} className="admin-kpi-card">
      <div className="kpi-top">
        <div className="kpi-icon-box">{icon}</div>
        <span className="kpi-val">{value}</span>
      </div>
      <div className="kpi-bottom">
        <strong>{label}</strong>
        <span>{subtext}</span>
      </div>
    </Link>
  );
}
