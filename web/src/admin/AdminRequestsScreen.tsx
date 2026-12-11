import {
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Filter,
  LifeBuoy,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  Search,
  User,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import type { Booking, BookingStatus } from '../types';

type AdminRequestsScreenProps = {
  token: string;
  notify: (message: string, kind?: 'success' | 'error') => void;
};

const STATUS_FILTERS = [
  { label: 'All Requests', value: 'all' },
  { label: 'Pending / Requested', value: 'requested' },
  { label: 'Accepted', value: 'accepted' },
  { label: 'On The Way', value: 'on_the_way' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Completed', value: 'completed' },
  { label: 'Cancelled', value: 'cancelled' },
  { label: 'Declined', value: 'declined' },
];

export function AdminRequestsScreen({ token: propsToken, notify }: AdminRequestsScreenProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [requests, setRequests] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<string>(
    searchParams.get('status') || 'all',
  );
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [selectedRequest, setSelectedRequest] = useState<Booking | null>(null);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const effectiveToken = propsToken || localStorage.getItem('wb_access_token') || '';

  const loadRequests = useCallback(
    (silent = false) => {
      const activeToken = effectiveToken || localStorage.getItem('wb_access_token') || '';
      if (!activeToken) return;
      if (!silent) setLoading(true);
      api
        .adminRequests(activeToken, {
          status: selectedStatus !== 'all' ? selectedStatus : undefined,
          search: searchQuery.trim() || undefined,
        })
        .then((res) => {
          setRequests(res.list);
          const reqId = searchParams.get('id');
          if (reqId) {
            const match = res.list.find((r) => String(r.id) === reqId);
            if (match) setSelectedRequest(match);
          }
        })
        .catch((err) => {
          if (!silent) {
            notify(err instanceof Error ? err.message : 'Could not load requests.', 'error');
          }
        })
        .finally(() => {
          if (!silent) setLoading(false);
        });
    },
    [effectiveToken, selectedStatus, searchQuery, searchParams, notify],
  );

  useEffect(() => {
    loadRequests(false);
    const interval = setInterval(() => loadRequests(true), 15000);
    return () => clearInterval(interval);
  }, [loadRequests]);

  async function handleUpdateStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedRequest) return;
    const form = new FormData(event.currentTarget);
    const newStatus = String(form.get('status') || '');
    const reason = String(form.get('reason') || '');

    setUpdatingStatus(true);
    try {
      const res = await api.adminUpdateRequestStatus(effectiveToken, selectedRequest.id, newStatus, reason);
      notify(res.message);
      setSelectedRequest(res.booking);
      setStatusModalOpen(false);
      loadRequests(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update request status.', 'error');
    } finally {
      setUpdatingStatus(false);
    }
  }

  return (
    <div className="admin-screen-content">
      {/* Page Header */}
      <div className="admin-page-header">
        <div>
          <h1>Request & Job Management</h1>
          <p>Monitor, inspect, and govern all job requests across the platform</p>
        </div>
        <button
          type="button"
          className="admin-secondary-btn"
          onClick={() => loadRequests(false)}
          disabled={loading}
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="admin-filters-bar">
        <div className="search-input-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by ID, customer, worker, category, address..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
            }}
          />
          {searchQuery && (
            <button type="button" onClick={() => setSearchQuery('')} className="clear-search">
              <X size={14} />
            </button>
          )}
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

      {/* Requests Table Card */}
      <div className="admin-card">
        <div className="admin-table-wrap">
          <table className="admin-data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Service & Description</th>
                <th>Customer</th>
                <th>Worker</th>
                <th>Location & Coordinates</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Timeline</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="table-loading-row">
                    Loading requests...
                  </td>
                </tr>
              ) : requests.length > 0 ? (
                requests.map((booking) => {
                  const workerName =
                    (booking.worker as any)?.user?.username ||
                    (booking.worker as any)?.username ||
                    'Worker';
                  const workerCategory = booking.worker?.category || 'Specialist';
                  const workerRating = booking.worker?.rating ?? '5.0';
                  const customerName = booking.customer?.username || 'Customer';
                  const customerContact =
                    booking.customer?.phone_number || booking.customer?.email || 'N/A';
                  const createdDateStr = booking.created_at
                    ? `${new Date(booking.created_at).toLocaleDateString()} ${new Date(booking.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                    : 'N/A';

                  return (
                    <tr key={booking.id} className="interactive-row">
                      <td>
                        <span className="id-badge">#{booking.id}</span>
                      </td>
                      <td>
                        <div className="table-service-cell">
                          <strong>{booking.service_category}</strong>
                          <small className="line-clamp">{booking.description || 'No description provided'}</small>
                        </div>
                      </td>
                      <td>
                        <div className="table-user-cell">
                          <strong>{customerName}</strong>
                          <small>{customerContact}</small>
                        </div>
                      </td>
                      <td>
                        <div className="table-user-cell">
                          <strong>{workerName}</strong>
                          <small>{workerCategory} • ⭐ {workerRating}</small>
                        </div>
                      </td>
                      <td>
                        <div className="table-location-cell">
                          <span><MapPin size={13} /> {booking.address || 'Address not specified'}</span>
                          {booking.service_latitude && booking.service_longitude && (
                            <small className="coords-text">
                              {Number(booking.service_latitude).toFixed(4)}, {Number(booking.service_longitude).toFixed(4)}
                            </small>
                          )}
                        </div>
                      </td>
                      <td>
                        <strong>₹{booking.total_amount}</strong>
                      </td>
                      <td>
                        <span className={`status-pill ${booking.status}`}>
                          {booking.status_display}
                        </span>
                      </td>
                      <td>
                        <small>{createdDateStr}</small>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="table-action-btn"
                          onClick={() => setSelectedRequest(booking)}
                        >
                          <Eye size={15} /> Details
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="table-empty-row">
                    No requests found matching current criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Request Details Modal */}
      {selectedRequest && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={() => setSelectedRequest(null)}
        >
          <div
            className="admin-detail-modal"
            role="dialog"
            aria-modal="true"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <span className="modal-eyebrow">Request #{selectedRequest.id}</span>
                <h2>{selectedRequest.service_category}</h2>
              </div>
              <button
                type="button"
                className="close-btn"
                onClick={() => setSelectedRequest(null)}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <div className="modal-body-grid">
              {/* Left Column: Details */}
              <div className="detail-col">
                <div className="detail-section">
                  <h4>Customer Information</h4>
                  <div className="user-info-card">
                    <div className="avatar-circle">
                      {(selectedRequest.customer?.username || 'Customer').slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <strong>{selectedRequest.customer?.username || 'Customer'}</strong>
                      <p>{selectedRequest.customer?.email || 'N/A'}</p>
                      <small>{selectedRequest.customer?.phone_number || 'No phone provided'}</small>
                    </div>
                  </div>
                </div>

                <div className="detail-section">
                  <h4>Assigned Worker</h4>
                  <div className="user-info-card">
                    <div className="avatar-circle worker">
                      {((selectedRequest.worker as any)?.user?.username || (selectedRequest.worker as any)?.username || 'Worker').slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <strong>{(selectedRequest.worker as any)?.user?.username || (selectedRequest.worker as any)?.username || 'Worker'}</strong>
                      <p>{selectedRequest.worker?.category || 'Specialist'} • Rate: ₹{selectedRequest.worker?.price || '0'}/hr</p>
                      <small>{(selectedRequest.worker as any)?.user?.phone_number || (selectedRequest.worker as any)?.phone_number || 'No phone provided'}</small>
                    </div>
                  </div>
                </div>

                <div className="detail-section">
                  <h4>Job Description & Notes</h4>
                  <p className="detail-desc-box">
                    {selectedRequest.description || 'No additional job description provided.'}
                  </p>
                </div>

                {selectedRequest.review && (
                  <div className="detail-section">
                    <h4>Customer Review & Rating</h4>
                    <div className="review-box">
                      <strong>⭐ {selectedRequest.review.rating} / 5 Stars</strong>
                      <p>"{selectedRequest.review.feedback || 'No review comment.'}"</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Status & Map Info */}
              <div className="detail-col">
                <div className="detail-section">
                  <h4>Status & Financials</h4>
                  <div className="metric-box-pair">
                    <div className="m-box">
                      <span>Status</span>
                      <strong className={`status-text ${selectedRequest.status}`}>
                        {selectedRequest.status_display}
                      </strong>
                    </div>
                    <div className="m-box">
                      <span>Total Agreed Budget</span>
                      <strong>₹{selectedRequest.total_amount}</strong>
                    </div>
                  </div>
                </div>

                <div className="detail-section">
                  <h4>Service Location</h4>
                  <div className="location-detail-card">
                    <p><strong>Address:</strong> {selectedRequest.address}</p>
                    {selectedRequest.service_latitude && selectedRequest.service_longitude ? (
                      <p className="coords">
                        <strong>Coordinates:</strong> {selectedRequest.service_latitude}, {selectedRequest.service_longitude}
                      </p>
                    ) : (
                      <p className="muted">Coordinates not captured.</p>
                    )}
                  </div>
                </div>

                <div className="detail-section">
                  <h4>Lifecycle Timestamps</h4>
                  <div className="timeline-mini">
                    <div className="t-item">
                      <Clock size={14} />
                      <span>Created: {new Date(selectedRequest.created_at).toLocaleString()}</span>
                    </div>
                    <div className="t-item">
                      <CalendarDays size={14} />
                      <span>Scheduled For: {new Date(selectedRequest.scheduled_at).toLocaleString()}</span>
                    </div>
                    <div className="t-item">
                      <CheckCircle2 size={14} />
                      <span>Last Updated: {new Date(selectedRequest.updated_at).toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                {/* Related ticket notification if any */}
                {(selectedRequest as any).related_ticket && (
                  <div className="ticket-link-callout">
                    <LifeBuoy size={16} />
                    <div>
                      <strong>Related Support Ticket #{(selectedRequest as any).related_ticket.id}</strong>
                      <p>{(selectedRequest as any).related_ticket.subject}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="admin-primary-btn"
                onClick={() => setStatusModalOpen(true)}
              >
                Change Status / Cancel Request
              </button>
              <button
                type="button"
                className="admin-secondary-btn"
                onClick={() => setSelectedRequest(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Status Change Modal */}
      {statusModalOpen && selectedRequest && (
        <div
          className="modal-backdrop sub-modal"
          role="presentation"
          onMouseDown={() => setStatusModalOpen(false)}
        >
          <div
            className="admin-small-modal"
            role="dialog"
            aria-modal="true"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3>Update Status for #{selectedRequest.id}</h3>
              <button
                type="button"
                className="close-btn"
                onClick={() => setStatusModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateStatus} className="form-stack">
              <label className="field">
                <span>Select New Status</span>
                <select name="status" defaultValue={selectedRequest.status}>
                  <option value="requested">Requested / Pending</option>
                  <option value="accepted">Accepted</option>
                  <option value="on_the_way">On The Way</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="declined">Declined</option>
                </select>
              </label>

              <label className="field">
                <span>Reason / Admin Audit Note</span>
                <textarea
                  name="reason"
                  placeholder="Provide reason for this administrative status change..."
                  required
                />
              </label>

              <div className="modal-footer">
                <button className="admin-primary-btn" disabled={updatingStatus}>
                  {updatingStatus ? 'Updating...' : 'Confirm Status Change'}
                </button>
                <button
                  type="button"
                  className="admin-secondary-btn"
                  onClick={() => setStatusModalOpen(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
