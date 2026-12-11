import {
  CalendarDays,
  CheckCircle2,
  Eye,
  LifeBuoy,
  Lock,
  Mail,
  MapPin,
  Phone,
  Power,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserRound,
  UserX,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import type { AuditLogItem, Booking, SupportTicket, User } from '../types';

type AdminUsersScreenProps = {
  token: string;
  notify: (message: string, kind?: 'success' | 'error') => void;
};

export function AdminUsersScreen({ token: propsToken, notify }: AdminUsersScreenProps) {
  const [searchParams] = useSearchParams();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedUserDetail, setSelectedUserDetail] = useState<{
    user: User;
    bookings: Booking[];
    tickets: SupportTicket[];
    activity_logs: AuditLogItem[];
  } | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [togglingUserId, setTogglingUserId] = useState<number | null>(null);

  const effectiveToken = propsToken || localStorage.getItem('wb_access_token') || '';

  const loadUsers = useCallback(() => {
    const activeToken = effectiveToken || localStorage.getItem('wb_access_token') || '';
    if (!activeToken) return;
    setLoading(true);
    api
      .adminUsers(activeToken, {
        search: searchQuery.trim() || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
      })
      .then((res) => {
        setUsers(res.list);
        const userId = searchParams.get('id');
        if (userId) {
          inspectUser(Number(userId));
        }
      })
      .catch((err) => notify(err instanceof Error ? err.message : 'Could not load users.', 'error'))
      .finally(() => setLoading(false));
  }, [effectiveToken, searchQuery, roleFilter, statusFilter, searchParams, notify]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function inspectUser(userId: number) {
    setLoadingDetail(true);
    try {
      const res = await api.adminUserDetail(effectiveToken, userId);
      setSelectedUserDetail(res);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load user details.', 'error');
    } finally {
      setLoadingDetail(false);
    }
  }

  async function toggleUserActive(user: User) {
    const action = user.is_active ? 'deactivate' : 'activate';
    if (
      !window.confirm(
        `Are you sure you want to ${action} user "${user.username}"? ${
          user.is_active ? 'They will no longer be able to log in.' : 'They will be allowed to log in.'
        }`,
      )
    ) {
      return;
    }

    setTogglingUserId(user.id);
    try {
      const res = await api.adminToggleUserActive(effectiveToken, user.id);
      notify(res.message);
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, is_active: !u.is_active } : u)));
      if (selectedUserDetail && selectedUserDetail.user.id === user.id) {
        setSelectedUserDetail((prev) =>
          prev ? { ...prev, user: { ...prev.user, is_active: !prev.user.is_active } } : null,
        );
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update user active status.', 'error');
    } finally {
      setTogglingUserId(null);
    }
  }

  return (
    <div className="admin-screen-content">
      {/* Page Header */}
      <div className="admin-page-header">
        <div>
          <h1>User Management Directory</h1>
          <p>Govern user accounts, view booking history, and manage platform permissions</p>
        </div>
        <button
          type="button"
          className="admin-secondary-btn"
          onClick={loadUsers}
          disabled={loading}
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          <span>Refresh Directory</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="admin-filters-bar">
        <div className="search-input-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by name, email, phone, address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="filter-dropdowns">
          <select
            className="filter-select"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">All Account Roles</option>
            <option value="customer">Customer Accounts</option>
            <option value="worker">Worker Accounts</option>
            <option value="admin">Administrator Accounts</option>
          </select>

          <select
            className="filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Deactivated Only</option>
          </select>
        </div>
      </div>

      {/* Users Table Card */}
      <div className="admin-card">
        <div className="admin-table-wrap">
          <table className="admin-data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Contact</th>
                <th>Location</th>
                <th>Status</th>
                <th>Joined Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="table-loading-row">
                    Loading user records...
                  </td>
                </tr>
              ) : users.length > 0 ? (
                users.map((u) => (
                  <tr key={u.id} className="interactive-row">
                    <td>
                      <div className="table-user-cell">
                        <strong>{u.username}</strong>
                        <small>{u.email}</small>
                      </div>
                    </td>
                    <td>
                      <span className={`role-badge ${u.role}`}>
                        {u.role ? u.role.toUpperCase() : 'USER'}
                      </span>
                    </td>
                    <td>
                      <span>{u.phone_number || 'N/A'}</span>
                    </td>
                    <td>
                      <small><MapPin size={12} /> {u.location || 'Location unavailable'}</small>
                    </td>
                    <td>
                      <span className={`status-pill ${u.is_active !== false ? 'completed' : 'cancelled'}`}>
                        {u.is_active !== false ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td>
                      <small>{(u as any).date_joined ? new Date((u as any).date_joined).toLocaleDateString() : 'N/A'}</small>
                    </td>
                    <td>
                      <div className="table-btn-group">
                        <button
                          type="button"
                          className="table-action-btn"
                          onClick={() => inspectUser(u.id)}
                        >
                          <Eye size={14} /> Profile
                        </button>
                        <button
                          type="button"
                          className={`table-action-btn ${u.is_active !== false ? 'danger' : 'success'}`}
                          onClick={() => toggleUserActive(u)}
                          disabled={togglingUserId === u.id}
                        >
                          <Power size={14} /> {u.is_active !== false ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="table-empty-row">
                    No users found matching search filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Full Profile Detail Modal */}
      {selectedUserDetail && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={() => setSelectedUserDetail(null)}
        >
          <div
            className="admin-detail-modal"
            role="dialog"
            aria-modal="true"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <span className="modal-eyebrow">User #{selectedUserDetail.user.id}</span>
                <h2>{selectedUserDetail.user.username}</h2>
              </div>
              <button
                type="button"
                className="close-btn"
                onClick={() => setSelectedUserDetail(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="modal-body-grid">
              <div className="detail-col">
                <div className="detail-section">
                  <h4>Account Overview</h4>
                  <div className="facts-grid-two">
                    <div className="fact-item">
                      <span>Email</span>
                      <strong>{selectedUserDetail.user.email}</strong>
                    </div>
                    <div className="fact-item">
                      <span>Phone Number</span>
                      <strong>{selectedUserDetail.user.phone_number || 'N/A'}</strong>
                    </div>
                    <div className="fact-item">
                      <span>Role</span>
                      <strong className={`role-badge ${selectedUserDetail.user.role}`}>
                        {selectedUserDetail.user.role.toUpperCase()}
                      </strong>
                    </div>
                    <div className="fact-item">
                      <span>Account Status</span>
                      <strong className={selectedUserDetail.user.is_active !== false ? 'success-text' : 'danger-text'}>
                        {selectedUserDetail.user.is_active !== false ? 'Active Account' : 'Deactivated'}
                      </strong>
                    </div>
                    <div className="fact-item">
                      <span>Primary Location</span>
                      <strong>{selectedUserDetail.user.location || 'N/A'}</strong>
                    </div>
                    <div className="fact-item">
                      <span>Registered On</span>
                      <strong>
                        {(selectedUserDetail.user as any).date_joined
                          ? new Date((selectedUserDetail.user as any).date_joined).toLocaleDateString()
                          : 'N/A'}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="detail-section">
                  <h4>Support Tickets ({selectedUserDetail.tickets.length})</h4>
                  {selectedUserDetail.tickets.length > 0 ? (
                    <div className="mini-sublist">
                      {selectedUserDetail.tickets.map((t) => (
                        <div key={t.id} className="sublist-item">
                          <div>
                            <strong>#{t.id}: {t.subject}</strong>
                            <p>{t.message}</p>
                          </div>
                          <span className={`status-pill ${t.status}`}>{t.status_display}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="muted">No support tickets submitted by this user.</p>
                  )}
                </div>
              </div>

              <div className="detail-col">
                <div className="detail-section">
                  <h4>Recent Booking History ({selectedUserDetail.bookings.length})</h4>
                  {selectedUserDetail.bookings.length > 0 ? (
                    <div className="mini-sublist">
                      {selectedUserDetail.bookings.map((b) => (
                        <div key={b.id} className="sublist-item">
                          <div>
                            <strong>Req #{b.id} - {b.service_category} (₹{b.total_amount})</strong>
                            <small>{b.address} • {new Date(b.created_at).toLocaleDateString()}</small>
                          </div>
                          <span className={`status-pill ${b.status}`}>{b.status_display}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="muted">No bookings recorded for this user.</p>
                  )}
                </div>

                <div className="detail-section">
                  <h4>Administrative Audit Trail</h4>
                  {selectedUserDetail.activity_logs.length > 0 ? (
                    <div className="mini-sublist">
                      {selectedUserDetail.activity_logs.map((log) => (
                        <div key={log.id} className="sublist-item">
                          <div>
                            <strong>{log.action}</strong>
                            <p>{log.description}</p>
                            <small>{new Date(log.created_at).toLocaleString()}</small>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="muted">No administrative actions logged on this user.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className={`admin-primary-btn ${selectedUserDetail.user.is_active !== false ? 'danger' : ''}`}
                onClick={() => toggleUserActive(selectedUserDetail.user)}
                disabled={togglingUserId === selectedUserDetail.user.id}
              >
                {selectedUserDetail.user.is_active !== false
                  ? 'Deactivate User Account'
                  : 'Reactivate User Account'}
              </button>
              <button
                type="button"
                className="admin-secondary-btn"
                onClick={() => setSelectedUserDetail(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
