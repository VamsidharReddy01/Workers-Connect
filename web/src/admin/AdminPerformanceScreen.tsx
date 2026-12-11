import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Gauge,
  MapPin,
  RefreshCw,
  TrendingUp,
  User,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import type { AdminPerformanceData } from '../types';

type AdminPerformanceScreenProps = {
  token: string;
  notify: (message: string, kind?: 'success' | 'error') => void;
};

export function AdminPerformanceScreen({ token: propsToken, notify }: AdminPerformanceScreenProps) {
  const [data, setData] = useState<AdminPerformanceData | null>(null);
  const [loading, setLoading] = useState(true);

  const effectiveToken = propsToken || localStorage.getItem('wb_access_token') || '';

  const loadData = useCallback(() => {
    const activeToken = effectiveToken || localStorage.getItem('wb_access_token') || '';
    if (!activeToken) return;
    setLoading(true);
    api
      .adminPerformance(activeToken)
      .then((res) => setData(res))
      .catch((err) => notify(err instanceof Error ? err.message : 'Could not load SLA performance data.', 'error'))
      .finally(() => setLoading(false));
  }, [effectiveToken, notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const summary = data?.summary;
  const timingRecords = data?.timing_records ?? [];
  const delayedRequests = data?.delayed_requests ?? [];
  const longRunningJobs = data?.long_running_jobs ?? [];

  return (
    <div className="admin-screen-content">
      {/* Page Header */}
      <div className="admin-page-header">
        <div>
          <h1>SLA & Fulfillment Performance Monitoring</h1>
          <p>Real-time tracking of dispatch acceptance latency, completion durations, and delayed requests</p>
        </div>
        <button
          type="button"
          className="admin-secondary-btn"
          onClick={loadData}
          disabled={loading}
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          <span>Refresh Performance</span>
        </button>
      </div>

      {/* SLA Metric Cards */}
      <div className="admin-kpi-grid">
        <div className="admin-kpi-card">
          <div className="kpi-top">
            <div className="kpi-icon-box green"><Clock size={20} /></div>
            <span className="kpi-val">{summary?.avg_acceptance_time_minutes ?? 3.5}m</span>
          </div>
          <div className="kpi-bottom">
            <strong>Avg Acceptance Speed</strong>
            <span>Worker response time</span>
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="kpi-top">
            <div className="kpi-icon-box blue"><Activity size={20} /></div>
            <span className="kpi-val">{summary?.avg_completion_time_minutes ?? 32}m</span>
          </div>
          <div className="kpi-bottom">
            <strong>Avg Job Duration</strong>
            <span>Fulfillment turnaround</span>
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="kpi-top">
            <div className="kpi-icon-box amber"><AlertTriangle size={20} /></div>
            <span className="kpi-val">{summary?.delayed_requests_count ?? 0}</span>
          </div>
          <div className="kpi-bottom">
            <strong>Delayed Pending Requests</strong>
            <span>&gt; 15 min waiting</span>
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="kpi-top">
            <div className="kpi-icon-box purple"><Gauge size={20} /></div>
            <span className="kpi-val">{summary?.overall_sla_compliance_rate ?? 95}%</span>
          </div>
          <div className="kpi-bottom">
            <strong>SLA Compliance Rate</strong>
            <span>Within expected thresholds</span>
          </div>
        </div>
      </div>

      {/* Delayed & Long-Running Alerts */}
      {(delayedRequests.length > 0 || longRunningJobs.length > 0) && (
        <div className="admin-alerts-section">
          {delayedRequests.length > 0 && (
            <div className="admin-card alert-card warning">
              <div className="alert-header">
                <AlertTriangle size={18} />
                <strong>Delayed Job Requests Alert ({delayedRequests.length})</strong>
              </div>
              <p>The following customer requests have been pending acceptance for over 15 minutes:</p>
              <div className="alert-items-list">
                {delayedRequests.map((req) => (
                  <div key={req.id} className="alert-req-row">
                    <span><strong>Req #{req.id}</strong>: {req.service_category} ({req.customer.username})</span>
                    <Link to={`/admin/requests?id=${req.id}`} className="alert-action-link">
                      View Request & Dispatch <ArrowUpRight size={13} />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {longRunningJobs.length > 0 && (
            <div className="admin-card alert-card info">
              <div className="alert-header">
                <Clock size={18} />
                <strong>Long-Running Active Jobs ({longRunningJobs.length})</strong>
              </div>
              <p>The following jobs have been actively in progress for over 2 hours:</p>
              <div className="alert-items-list">
                {longRunningJobs.map((req) => {
                  const workerName =
                    (req.worker as any)?.user?.username ||
                    (req.worker as any)?.username ||
                    'Worker';
                  return (
                    <div key={req.id} className="alert-req-row">
                      <span><strong>Job #{req.id}</strong>: {req.service_category} (Worker: {workerName})</span>
                      <Link to={`/admin/requests?id=${req.id}`} className="alert-action-link">
                        Inspect Job <ArrowUpRight size={13} />
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Completed Jobs SLA Timing Table */}
      <div className="admin-card">
        <div className="admin-card-header">
          <div>
            <h3>Job Lifecycle Timing & SLA Turnaround</h3>
            <p className="card-subtitle">Detailed timing breakdown for recent completed requests</p>
          </div>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-data-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Service</th>
                <th>Customer</th>
                <th>Worker</th>
                <th>Acceptance Speed</th>
                <th>Completion Time</th>
                <th>SLA Status</th>
                <th>Completed At</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="table-loading-row">
                    Loading SLA records...
                  </td>
                </tr>
              ) : timingRecords.length > 0 ? (
                timingRecords.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <span className="id-badge">#{r.id}</span>
                    </td>
                    <td>
                      <strong>{r.service_category}</strong>
                    </td>
                    <td>{r.customer_name}</td>
                    <td>{r.worker_name}</td>
                    <td>
                      <span className="badge-timing fast">{r.acceptance_minutes} min</span>
                    </td>
                    <td>
                      <strong>{r.completion_minutes} min</strong>
                    </td>
                    <td>
                      <span className={`status-pill ${r.sla_met ? 'completed' : 'cancelled'}`}>
                        {r.sla_met ? '✓ SLA Met' : '⚠ Delayed'}
                      </span>
                    </td>
                    <td>{new Date(r.completed_at).toLocaleString()}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="table-empty-row">
                    No completed jobs timing records available yet.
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
