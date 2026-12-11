import {
  Calendar,
  Filter,
  Globe,
  RefreshCw,
  Search,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import type { AuditLogItem } from '../types';

type AdminActivityLogsScreenProps = {
  token: string;
  notify: (message: string, kind?: 'success' | 'error') => void;
};

export function AdminActivityLogsScreen({ token: propsToken, notify }: AdminActivityLogsScreenProps) {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');

  const effectiveToken = propsToken || localStorage.getItem('wb_access_token') || '';

  const loadLogs = useCallback(() => {
    const activeToken = effectiveToken || localStorage.getItem('wb_access_token') || '';
    if (!activeToken) return;
    setLoading(true);
    api
      .adminActivityLogs(activeToken, {
        search: searchQuery.trim() || undefined,
        action: actionFilter || undefined,
        entity: entityFilter || undefined,
      })
      .then((res) => setLogs(res.list))
      .catch((err) => notify(err instanceof Error ? err.message : 'Could not load audit logs.', 'error'))
      .finally(() => setLoading(false));
  }, [effectiveToken, searchQuery, actionFilter, entityFilter, notify]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="admin-screen-content">
      {/* Page Header */}
      <div className="admin-page-header">
        <div>
          <h1>Administrative Activity & Audit Trail</h1>
          <p>Chronological immutable record of governance events, status overrides, and security access</p>
        </div>
        <button
          type="button"
          className="admin-secondary-btn"
          onClick={loadLogs}
          disabled={loading}
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          <span>Refresh Logs</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="admin-filters-bar">
        <div className="search-input-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search logs by action, description, admin username..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="filter-dropdowns">
          <select
            className="filter-select"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
          >
            <option value="">All Action Types</option>
            <option value="ADMIN_LOGIN">Admin Login</option>
            <option value="UPDATE_REQUEST_STATUS">Update Request Status</option>
            <option value="ACTIVATE_USER">Activate User</option>
            <option value="DEACTIVATE_USER">Deactivate User</option>
            <option value="UPDATE_TICKET">Update Ticket</option>
            <option value="UPDATE_WORKER_ONLINE">Update Worker Online</option>
          </select>

          <select
            className="filter-select"
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
          >
            <option value="">All Target Entities</option>
            <option value="User">User</option>
            <option value="WorkerProfile">Worker Profile</option>
            <option value="Booking">Booking / Job Request</option>
            <option value="SupportTicket">Support Ticket</option>
          </select>
        </div>
      </div>

      {/* Audit Logs Table Card */}
      <div className="admin-card">
        <div className="admin-table-wrap">
          <table className="admin-data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Admin User</th>
                <th>Action Type</th>
                <th>Target Entity</th>
                <th>Entity ID</th>
                <th>Description</th>
                <th>Client IP</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="table-loading-row">
                    Loading audit trail...
                  </td>
                </tr>
              ) : logs.length > 0 ? (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <small>
                        {new Date(log.created_at).toLocaleDateString()} {new Date(log.created_at).toLocaleTimeString()}
                      </small>
                    </td>
                    <td>
                      <div className="table-user-cell">
                        <strong>{log.admin_username || 'System'}</strong>
                        <small>{log.admin_email}</small>
                      </div>
                    </td>
                    <td>
                      <span className="badge-action-type">{log.action}</span>
                    </td>
                    <td>
                      <span className="entity-tag">{log.entity}</span>
                    </td>
                    <td>
                      <span className="id-badge">{log.entity_id ? `#${log.entity_id}` : '—'}</span>
                    </td>
                    <td>
                      <span className="log-desc-text">{log.description}</span>
                    </td>
                    <td>
                      <small className="ip-badge">{log.ip_address || '—'}</small>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="table-empty-row">
                    No activity logs recorded matching criteria.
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
