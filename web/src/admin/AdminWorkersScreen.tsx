import {
  Briefcase,
  CalendarDays,
  CheckCircle2,
  DollarSign,
  Eye,
  Image as ImageIcon,
  MapPin,
  Phone,
  Power,
  RefreshCw,
  Search,
  Star,
  User,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import type { Booking, WorkerProfile } from '../types';

type AdminWorkersScreenProps = {
  token: string;
  notify: (message: string, kind?: 'success' | 'error') => void;
};

export function AdminWorkersScreen({ token: propsToken, notify }: AdminWorkersScreenProps) {
  const [searchParams] = useSearchParams();
  const [workers, setWorkers] = useState<WorkerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [categoriesList, setCategoriesList] = useState<string[]>([]);
  const [selectedWorkerDetail, setSelectedWorkerDetail] = useState<{
    profile: WorkerProfile;
    bookings: Booking[];
  } | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [togglingWorkerId, setTogglingWorkerId] = useState<number | null>(null);

  const effectiveToken = propsToken || localStorage.getItem('wb_access_token') || '';

  const loadWorkers = useCallback(() => {
    const activeToken = effectiveToken || localStorage.getItem('wb_access_token') || '';
    if (!activeToken) return;
    setLoading(true);
    api
      .adminWorkers(activeToken, {
        search: searchQuery.trim() || undefined,
        category: categoryFilter || undefined,
        availability: availabilityFilter || undefined,
      })
      .then((res) => {
        setWorkers(res.list);
        const workerId = searchParams.get('id');
        if (workerId) {
          inspectWorker(Number(workerId));
        }
      })
      .catch((err) => notify(err instanceof Error ? err.message : 'Could not load workers.', 'error'))
      .finally(() => setLoading(false));
  }, [effectiveToken, searchQuery, categoryFilter, availabilityFilter, searchParams, notify]);

  useEffect(() => {
    loadWorkers();
    api.jobCategories().then((res) => setCategoriesList(res.list)).catch(() => undefined);
  }, [loadWorkers]);

  async function inspectWorker(workerId: number) {
    setLoadingDetail(true);
    try {
      const res = await api.adminWorkerDetail(effectiveToken, workerId);
      setSelectedWorkerDetail(res);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load worker details.', 'error');
    } finally {
      setLoadingDetail(false);
    }
  }

  async function toggleWorkerOnline(worker: WorkerProfile) {
    setTogglingWorkerId(worker.id);
    try {
      const res = await api.adminToggleWorkerActive(effectiveToken, worker.id, 'online');
      notify(res.message);
      setWorkers((prev) =>
        prev.map((w) => (w.id === worker.id ? { ...w, is_online: !w.is_online } : w)),
      );
      if (selectedWorkerDetail && selectedWorkerDetail.profile.id === worker.id) {
        setSelectedWorkerDetail((prev) =>
          prev ? { ...prev, profile: { ...prev.profile, is_online: !prev.profile.is_online } } : null,
        );
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not toggle worker availability.', 'error');
    } finally {
      setTogglingWorkerId(null);
    }
  }

  return (
    <div className="admin-screen-content">
      {/* Page Header */}
      <div className="admin-page-header">
        <div>
          <h1>Worker Directory & Governance</h1>
          <p>Inspect worker performance, trade categories, pricing, and job fulfillment statistics</p>
        </div>
        <button
          type="button"
          className="admin-secondary-btn"
          onClick={loadWorkers}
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
            placeholder="Search by worker name, category, location, email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="filter-dropdowns">
          <select
            className="filter-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Trade Categories</option>
            {categoriesList.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            className="filter-select"
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
          >
            <option value="">All Availability States</option>
            <option value="online">Online / Available</option>
            <option value="offline">Offline Only</option>
          </select>
        </div>
      </div>

      {/* Workers Table Card */}
      <div className="admin-card">
        <div className="admin-table-wrap">
          <table className="admin-data-table">
            <thead>
              <tr>
                <th>Worker</th>
                <th>Trade Category</th>
                <th>Rate / Hr</th>
                <th>Rating & Reviews</th>
                <th>Experience</th>
                <th>Completed Jobs</th>
                <th>Availability</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="table-loading-row">
                    Loading registered workers...
                  </td>
                </tr>
              ) : workers.length > 0 ? (
                workers.map((w) => (
                  <tr key={w.id} className="interactive-row">
                    <td>
                      <div className="table-user-cell">
                        <strong>{w.user?.username || 'Worker'}</strong>
                        <small>{w.user?.email || 'N/A'}</small>
                      </div>
                    </td>
                    <td>
                      <span className="category-tag">{w.category}</span>
                    </td>
                    <td>
                      <strong>₹{w.price}/hr</strong>
                    </td>
                    <td>
                      <div className="rating-cell">
                        <Star size={14} className="star-icon" />
                        <strong>{w.rating}</strong>
                        <small>({w.total_reviews})</small>
                      </div>
                    </td>
                    <td>
                      <span>{w.experience_years}+ years</span>
                    </td>
                    <td>
                      <span className="badge-stat">
                        {(w as any).completed_jobs_count ?? 0} jobs
                      </span>
                    </td>
                    <td>
                      <span className={`status-pill ${w.is_online ? 'completed' : 'cancelled'}`}>
                        {w.is_online ? '● Online' : '○ Offline'}
                      </span>
                    </td>
                    <td>
                      <div className="table-btn-group">
                        <button
                          type="button"
                          className="table-action-btn"
                          onClick={() => inspectWorker(w.id)}
                        >
                          <Eye size={14} /> Profile
                        </button>
                        <button
                          type="button"
                          className={`table-action-btn ${w.is_online ? 'danger' : 'success'}`}
                          onClick={() => toggleWorkerOnline(w)}
                          disabled={togglingWorkerId === w.id}
                        >
                          <Power size={14} /> {w.is_online ? 'Set Offline' : 'Set Online'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="table-empty-row">
                    No workers found matching current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Worker Full Detail Modal */}
      {selectedWorkerDetail && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={() => setSelectedWorkerDetail(null)}
        >
          <div
            className="admin-detail-modal"
            role="dialog"
            aria-modal="true"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <span className="modal-eyebrow">Worker Profile #{selectedWorkerDetail.profile.id}</span>
                <h2>{selectedWorkerDetail.profile.user?.username || 'Worker'} — {selectedWorkerDetail.profile.category}</h2>
              </div>
              <button
                type="button"
                className="close-btn"
                onClick={() => setSelectedWorkerDetail(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="modal-body-grid">
              <div className="detail-col">
                <div className="detail-section">
                  <h4>Professional Profile</h4>
                  <div className="facts-grid-two">
                    <div className="fact-item">
                      <span>Full Name</span>
                      <strong>{selectedWorkerDetail.profile.user?.username || 'Worker'}</strong>
                    </div>
                    <div className="fact-item">
                      <span>Trade Specialty</span>
                      <strong>{selectedWorkerDetail.profile.category}</strong>
                    </div>
                    <div className="fact-item">
                      <span>Hourly Rate</span>
                      <strong>₹{selectedWorkerDetail.profile.price} / hr</strong>
                    </div>
                    <div className="fact-item">
                      <span>Experience</span>
                      <strong>{selectedWorkerDetail.profile.experience_years} Years</strong>
                    </div>
                    <div className="fact-item">
                      <span>Rating & Reviews</span>
                      <strong>⭐ {selectedWorkerDetail.profile.rating} ({selectedWorkerDetail.profile.total_reviews} Reviews)</strong>
                    </div>
                    <div className="fact-item">
                      <span>Total Earnings</span>
                      <strong className="success-text">₹{(selectedWorkerDetail.profile as any).total_earnings ?? '0.00'}</strong>
                    </div>
                  </div>
                </div>

                <div className="detail-section">
                  <h4>Worker Bio</h4>
                  <p className="detail-desc-box">
                    {selectedWorkerDetail.profile.bio || 'No personal bio provided.'}
                  </p>
                </div>

                <div className="detail-section">
                  <h4>Work Portfolio Photos ({selectedWorkerDetail.profile.work_images?.length ?? 0})</h4>
                  {selectedWorkerDetail.profile.work_images?.length ? (
                    <div className="portfolio-gallery-preview">
                      {selectedWorkerDetail.profile.work_images.map((img) => (
                        <div key={img.id} className="portfolio-thumb">
                          <img src={img.image_url ?? ''} alt={img.caption || 'Work sample'} />
                          {img.caption && <small>{img.caption}</small>}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="muted">No portfolio photos uploaded.</p>
                  )}
                </div>
              </div>

              <div className="detail-col">
                <div className="detail-section">
                  <h4>Location & Live Coordinates</h4>
                  <div className="location-detail-card">
                    <p><strong>Base Area:</strong> {selectedWorkerDetail.profile.user?.location || 'Not configured'}</p>
                    {selectedWorkerDetail.profile.latitude && selectedWorkerDetail.profile.longitude ? (
                      <p className="coords">
                        <strong>GPS Coordinates:</strong> {selectedWorkerDetail.profile.latitude}, {selectedWorkerDetail.profile.longitude}
                      </p>
                    ) : (
                      <p className="muted">GPS coordinates unavailable.</p>
                    )}
                  </div>
                </div>

                <div className="detail-section">
                  <h4>Current / Active Job Assignment</h4>
                  {(selectedWorkerDetail.profile as any).current_job ? (
                    <div className="active-job-alert-box">
                      <strong>Assigned to Job #{(selectedWorkerDetail.profile as any).current_job.id}</strong>
                      <p>Service: {(selectedWorkerDetail.profile as any).current_job.service_category}</p>
                      <p>Customer: {(selectedWorkerDetail.profile as any).current_job.customer_name}</p>
                      <small>Status: {(selectedWorkerDetail.profile as any).current_job.status_display}</small>
                    </div>
                  ) : (
                    <p className="muted">Worker is currently idle / not assigned to an active booking.</p>
                  )}
                </div>

                <div className="detail-section">
                  <h4>Recent Booking Dispatches ({selectedWorkerDetail.bookings.length})</h4>
                  {selectedWorkerDetail.bookings.length > 0 ? (
                    <div className="mini-sublist">
                      {selectedWorkerDetail.bookings.map((b) => (
                        <div key={b.id} className="sublist-item">
                          <div>
                            <strong>Req #{b.id} - {b.service_category} (₹{b.total_amount})</strong>
                            <small>Customer: {b.customer?.username || 'Customer'} • {new Date(b.created_at).toLocaleDateString()}</small>
                          </div>
                          <span className={`status-pill ${b.status}`}>{b.status_display}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="muted">No bookings recorded for this worker.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className={`admin-primary-btn ${selectedWorkerDetail.profile.is_online ? 'danger' : ''}`}
                onClick={() => toggleWorkerOnline(selectedWorkerDetail.profile)}
                disabled={togglingWorkerId === selectedWorkerDetail.profile.id}
              >
                {selectedWorkerDetail.profile.is_online ? 'Set Worker Offline' : 'Set Worker Online'}
              </button>
              <button
                type="button"
                className="admin-secondary-btn"
                onClick={() => setSelectedWorkerDetail(null)}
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
