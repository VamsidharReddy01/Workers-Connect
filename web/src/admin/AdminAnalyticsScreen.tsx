import {
  Activity,
  ArrowUpRight,
  BarChart2,
  Calendar,
  CheckCircle2,
  DollarSign,
  PieChart,
  RefreshCw,
  TrendingUp,
  Users,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import type { AdminAnalyticsData } from '../types';

type AdminAnalyticsScreenProps = {
  token: string;
  notify: (message: string, kind?: 'success' | 'error') => void;
};

const RANGES = [
  { label: 'Today', value: 'today' },
  { label: 'Past 7 Days', value: '7d' },
  { label: 'Past 30 Days', value: '30d' },
  { label: 'Past 3 Months', value: '3m' },
  { label: 'All Time', value: 'all' },
];

export function AdminAnalyticsScreen({ token: propsToken, notify }: AdminAnalyticsScreenProps) {
  const [data, setData] = useState<AdminAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedRange, setSelectedRange] = useState('30d');

  const effectiveToken = propsToken || localStorage.getItem('wb_access_token') || '';

  const loadData = useCallback(() => {
    const activeToken = effectiveToken || localStorage.getItem('wb_access_token') || '';
    if (!activeToken) return;
    setLoading(true);
    api
      .adminAnalytics(activeToken, selectedRange)
      .then((res) => setData(res))
      .catch((err) => notify(err instanceof Error ? err.message : 'Could not load analytics.', 'error'))
      .finally(() => setLoading(false));
  }, [effectiveToken, selectedRange, notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const requests = data?.requests;
  const workers = data?.workers;
  const users = data?.users;
  const categories = data?.categories ?? [];

  const maxDaily = Math.max(1, ...(requests?.daily_trend.map((d) => d.total) ?? [1]));

  return (
    <div className="admin-screen-content">
      {/* Page Header */}
      <div className="admin-page-header">
        <div>
          <h1>Platform Intelligence & Analytics</h1>
          <p>Holistic metrics on request growth, worker utilization, and category performance</p>
        </div>

        {/* Date Filter Pills */}
        <div className="date-filter-group">
          {RANGES.map((r) => (
            <button
              type="button"
              key={r.value}
              className={`pill-filter-btn ${selectedRange === r.value ? 'active' : ''}`}
              onClick={() => setSelectedRange(r.value)}
            >
              {r.label}
            </button>
          ))}
          <button
            type="button"
            className="admin-secondary-btn icon-only"
            onClick={loadData}
            title="Refresh analytics"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Top Metrics Row */}
      <div className="admin-kpi-grid">
        <div className="admin-kpi-card">
          <div className="kpi-top">
            <div className="kpi-icon-box blue"><TrendingUp size={20} /></div>
            <span className="kpi-val">{requests?.total ?? 0}</span>
          </div>
          <div className="kpi-bottom">
            <strong>Total Volume</strong>
            <span>In selected time frame</span>
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="kpi-top">
            <div className="kpi-icon-box green"><CheckCircle2 size={20} /></div>
            <span className="kpi-val">{requests?.completion_rate ?? 100}%</span>
          </div>
          <div className="kpi-bottom">
            <strong>Completion Rate</strong>
            <span>{requests?.completed ?? 0} fulfilled</span>
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="kpi-top">
            <div className="kpi-icon-box amber"><Users size={20} /></div>
            <span className="kpi-val">{users?.new ?? 0}</span>
          </div>
          <div className="kpi-bottom">
            <strong>New Signups</strong>
            <span>{users?.total ?? 0} platform users</span>
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="kpi-top">
            <div className="kpi-icon-box purple"><Wrench size={20} /></div>
            <span className="kpi-val">{workers?.active ?? 0}</span>
          </div>
          <div className="kpi-bottom">
            <strong>Active Worker Fleet</strong>
            <span>⭐ {workers?.avg_rating ?? 4.8} avg rating</span>
          </div>
        </div>
      </div>

      {/* Visual Charts Row */}
      <div className="admin-analytics-grid">
        {/* Request Trends Chart */}
        <div className="admin-card chart-card-span">
          <div className="admin-card-header">
            <div>
              <h3>Request Volume Timeline</h3>
              <p className="card-subtitle">Daily requests distribution and fulfillment</p>
            </div>
            <span className="badge-live">{selectedRange.toUpperCase()}</span>
          </div>

          {requests?.daily_trend && requests.daily_trend.length > 0 ? (
            <div className="svg-bar-chart-container">
              <div className="chart-bars-wrap">
                {requests.daily_trend.map((point, i) => {
                  const heightPercent = Math.max(8, (point.total / maxDaily) * 100);
                  const completedPercent = point.total > 0 ? (point.completed / point.total) * 100 : 0;
                  return (
                    <div key={i} className="bar-col" title={`${point.label}: ${point.total} requests (${point.completed} completed)`}>
                      <div className="bar-val">{point.total}</div>
                      <div className="bar-track">
                        <div
                          className="bar-fill-total"
                          style={{ height: `${heightPercent}%` }}
                        >
                          <div
                            className="bar-fill-completed"
                            style={{ height: `${completedPercent}%` }}
                          />
                        </div>
                      </div>
                      <span className="bar-label">{point.label}</span>
                    </div>
                  );
                })}
              </div>
              <div className="chart-legend-row">
                <span className="legend-item"><span className="swatch primary" /> Total Requests</span>
                <span className="legend-item"><span className="swatch green" /> Completed Requests</span>
              </div>
            </div>
          ) : (
            <div className="empty-chart">No trend data available for this range.</div>
          )}
        </div>

        {/* Service Category Performance Table */}
        <div className="admin-card category-breakdown-card">
          <div className="admin-card-header">
            <div>
              <h3>Trade Category Performance</h3>
              <p className="card-subtitle">Demand, completion rates, and platform volume</p>
            </div>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-data-table compact">
              <thead>
                <tr>
                  <th>Trade Category</th>
                  <th>Requests</th>
                  <th>Completed</th>
                  <th>Completion Rate</th>
                  <th>Volume ($)</th>
                </tr>
              </thead>
              <tbody>
                {categories.length > 0 ? (
                  categories.map((cat) => (
                    <tr key={cat.category}>
                      <td>
                        <strong>{cat.category}</strong>
                      </td>
                      <td>{cat.count}</td>
                      <td>{cat.completed}</td>
                      <td>
                        <div className="table-progress-cell">
                          <span>{cat.completion_rate}%</span>
                          <div className="mini-progress-bar">
                            <div
                              className="mini-fill"
                              style={{ width: `${cat.completion_rate}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td>
                        <strong>₹{cat.revenue}</strong>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="table-empty-row">
                      No category metrics available.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
