import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  LifeBuoy,
  MessageSquare,
  RefreshCw,
  Search,
  User,
  X,
  XCircle,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import type { SupportTicket } from '../types';

type AdminTicketsScreenProps = {
  token: string;
  notify: (message: string, kind?: 'success' | 'error') => void;
};

const STATUS_FILTERS = [
  { label: 'All Tickets', value: 'all' },
  { label: 'Open', value: 'open' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Resolved', value: 'resolved' },
  { label: 'Closed', value: 'closed' },
];

export function AdminTicketsScreen({ token: propsToken, notify }: AdminTicketsScreenProps) {
  const [searchParams] = useSearchParams();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState(searchParams.get('status') || 'all');
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [updatingTicket, setUpdatingTicket] = useState(false);

  const effectiveToken = propsToken || localStorage.getItem('wb_access_token') || '';

  const loadTickets = useCallback(() => {
    const activeToken = effectiveToken || localStorage.getItem('wb_access_token') || '';
    if (!activeToken) return;
    setLoading(true);
    api
      .adminTickets(activeToken, {
        status: selectedStatus !== 'all' ? selectedStatus : undefined,
        search: searchQuery.trim() || undefined,
      })
      .then((res) => {
        setTickets(res.list);
        const ticketId = searchParams.get('id');
        if (ticketId) {
          const match = res.list.find((t) => String(t.id) === ticketId);
          if (match) setSelectedTicket(match);
        }
      })
      .catch((err) => notify(err instanceof Error ? err.message : 'Could not load support tickets.', 'error'))
      .finally(() => setLoading(false));
  }, [effectiveToken, selectedStatus, searchQuery, searchParams, notify]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  async function handleUpdateTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedTicket) return;
    const form = new FormData(event.currentTarget);
    const newStatus = String(form.get('status') || '');
    const adminNote = String(form.get('admin_note') || '');

    setUpdatingTicket(true);
    try {
      const res = await api.adminUpdateTicket(effectiveToken, selectedTicket.id, {
        status: newStatus,
        admin_note: adminNote,
      });
      notify(res.message);
      setSelectedTicket(res.ticket);
      loadTickets();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update ticket.', 'error');
    } finally {
      setUpdatingTicket(false);
    }
  }

  return (
    <div className="admin-screen-content">
      {/* Page Header */}
      <div className="admin-page-header">
        <div>
          <h1>Support Ticket Governance</h1>
          <p>Review customer and worker disputes, inquiries, and platform resolution notes</p>
        </div>
        <button
          type="button"
          className="admin-secondary-btn"
          onClick={loadTickets}
          disabled={loading}
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          <span>Refresh Tickets</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="admin-filters-bar">
        <div className="search-input-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by subject, message content, user name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="status-pill-filters">
          {STATUS_FILTERS.map((f) => (
            <button
              type="button"
              key={f.value}
              className={`pill-filter-btn ${selectedStatus === f.value ? 'active' : ''}`}
              onClick={() => setSelectedStatus(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tickets Table Card */}
      <div className="admin-card">
        <div className="admin-table-wrap">
          <table className="admin-data-table">
            <thead>
              <tr>
                <th>Ticket ID</th>
                <th>Subject</th>
                <th>User / Submitter</th>
                <th>Status</th>
                <th>Admin Resolution Note</th>
                <th>Created At</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="table-loading-row">
                    Loading support tickets...
                  </td>
                </tr>
              ) : tickets.length > 0 ? (
                tickets.map((t) => (
                  <tr key={t.id} className="interactive-row">
                    <td>
                      <span className="id-badge">#{t.id}</span>
                    </td>
                    <td>
                      <div className="table-service-cell">
                        <strong>{t.subject}</strong>
                        <small className="line-clamp">{t.message}</small>
                      </div>
                    </td>
                    <td>
                      <div className="table-user-cell">
                        <strong>{(t as any).user?.username || 'User'}</strong>
                        <small>{(t as any).user?.email || 'N/A'}</small>
                      </div>
                    </td>
                    <td>
                      <span className={`status-pill ${t.status}`}>
                        {t.status_display}
                      </span>
                    </td>
                    <td>
                      <small className="line-clamp">{t.admin_note || 'No admin notes attached.'}</small>
                    </td>
                    <td>
                      <small>{new Date(t.created_at).toLocaleDateString()} {new Date(t.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="table-action-btn"
                        onClick={() => setSelectedTicket(t)}
                      >
                        <Eye size={14} /> Review
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="table-empty-row">
                    No support tickets found matching current criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ticket Detail & Resolution Modal */}
      {selectedTicket && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={() => setSelectedTicket(null)}
        >
          <div
            className="admin-detail-modal"
            role="dialog"
            aria-modal="true"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <span className="modal-eyebrow">Support Ticket #{selectedTicket.id}</span>
                <h2>{selectedTicket.subject}</h2>
              </div>
              <button
                type="button"
                className="close-btn"
                onClick={() => setSelectedTicket(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="modal-body-grid">
              <div className="detail-col">
                <div className="detail-section">
                  <h4>Submitter Profile</h4>
                  <div className="user-info-card">
                    <div className="avatar-circle">
                      {((selectedTicket as any).user?.username || 'U').slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <strong>{(selectedTicket as any).user?.username || 'User'}</strong>
                      <p>{(selectedTicket as any).user?.email}</p>
                      <small>Role: {(selectedTicket as any).user?.role?.toUpperCase() || 'CUSTOMER'}</small>
                    </div>
                  </div>
                </div>

                <div className="detail-section">
                  <h4>User Inquiry / Complaint Message</h4>
                  <div className="ticket-msg-box">
                    <MessageSquare size={16} />
                    <p>{selectedTicket.message}</p>
                  </div>
                </div>

                {(selectedTicket as any).related_booking && (
                  <div className="detail-section">
                    <h4>Associated Booking Request</h4>
                    <div className="related-booking-box">
                      <strong>Booking #{(selectedTicket as any).related_booking.id}: {(selectedTicket as any).related_booking.service_category}</strong>
                      <p>Status: {(selectedTicket as any).related_booking.status_display}</p>
                      <small>Scheduled: {new Date((selectedTicket as any).related_booking.scheduled_at).toLocaleString()}</small>
                    </div>
                  </div>
                )}
              </div>

              <div className="detail-col">
                <form onSubmit={handleUpdateTicket} className="form-stack">
                  <h4>Resolution & Governance</h4>

                  <label className="field">
                    <span>Ticket Status</span>
                    <select name="status" defaultValue={selectedTicket.status}>
                      <option value="open">Open / Unresolved</option>
                      <option value="in_progress">In Progress / Investigating</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                  </label>

                  <label className="field">
                    <span>Admin Resolution Note</span>
                    <textarea
                      name="admin_note"
                      defaultValue={selectedTicket.admin_note || ''}
                      placeholder="Add administrative notes, resolution summary, or customer communication details..."
                      rows={5}
                    />
                  </label>

                  <div className="modal-footer">
                    <button className="admin-primary-btn" disabled={updatingTicket}>
                      {updatingTicket ? 'Saving...' : 'Save Resolution'}
                    </button>
                    <button
                      type="button"
                      className="admin-secondary-btn"
                      onClick={() => setSelectedTicket(null)}
                    >
                      Close
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
