import {
  Briefcase,
  CheckCircle2,
  Clock,
  Filter,
  Layers,
  MapPin,
  Navigation,
  Phone,
  Radio,
  RefreshCw,
  Search,
  Star,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import type { AdminActiveRequestMarker, AdminTrackingData, AdminWorkerMarker } from '../types';
import { calculateHaversineDistance, formatDistance } from '../utils/location';

type AdminTrackingScreenProps = {
  token: string;
  notify: (message: string, kind?: 'success' | 'error') => void;
};

export function AdminTrackingScreen({ token: propsToken, notify }: AdminTrackingScreenProps) {
  const [data, setData] = useState<AdminTrackingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterAvailability, setFilterAvailability] = useState<'all' | 'available' | 'busy' | 'offline'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWorker, setSelectedWorker] = useState<AdminWorkerMarker | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<AdminActiveRequestMarker | null>(null);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>({
    lat: 17.4486,
    lng: 78.3908,
  });

  const effectiveToken = propsToken || localStorage.getItem('wb_access_token') || '';

  const loadData = useCallback(() => {
    const activeToken = effectiveToken || localStorage.getItem('wb_access_token') || '';
    if (!activeToken) return;
    setLoading(true);
    api
      .adminTracking(activeToken)
      .then((res) => {
        setData(res);
        if (res.workers.length > 0) {
          const firstWithCoords = res.workers.find((w) => w.latitude && w.longitude);
          if (firstWithCoords) {
            setMapCenter({ lat: firstWithCoords.latitude, lng: firstWithCoords.longitude });
          }
        }
      })
      .catch((err) => notify(err instanceof Error ? err.message : 'Could not load tracking data.', 'error'))
      .finally(() => setLoading(false));
  }, [effectiveToken, notify]);

  useEffect(() => {
    loadData();
    // Refresh tracking periodically every 30s
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, [loadData]);

  const filteredWorkers = useMemo(() => {
    if (!data) return [];
    return data.workers.filter((w) => {
      if (filterAvailability !== 'all' && w.availability !== filterAvailability) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          w.name.toLowerCase().includes(q) ||
          w.category.toLowerCase().includes(q) ||
          w.location_name.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data, filterAvailability, searchQuery]);

  return (
    <div className="admin-screen-content">
      {/* Page Header */}
      <div className="admin-page-header">
        <div>
          <h1>Live Worker & Request Fleet Tracking</h1>
          <p>Real-time geographic positions, availability status, and active job dispatch radar</p>
        </div>
        <button
          type="button"
          className="admin-secondary-btn"
          onClick={loadData}
          disabled={loading}
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          <span>Refresh Fleet</span>
        </button>
      </div>

      {/* Tracking Layout Grid */}
      <div className="admin-tracking-layout">
        {/* Sidebar Fleet List */}
        <aside className="admin-tracking-sidebar admin-card">
          <div className="tracking-sidebar-header">
            <h3>Worker Fleet</h3>
            <span className="live-tag">
              <span className="live-dot" /> LIVE POLLING
            </span>
          </div>

          <div className="tracking-stats-pills">
            <button
              type="button"
              className={`track-pill ${filterAvailability === 'all' ? 'active' : ''}`}
              onClick={() => setFilterAvailability('all')}
            >
              All ({data?.counts.total ?? 0})
            </button>
            <button
              type="button"
              className={`track-pill available ${filterAvailability === 'available' ? 'active' : ''}`}
              onClick={() => setFilterAvailability('available')}
            >
              Available ({data?.counts.available ?? 0})
            </button>
            <button
              type="button"
              className={`track-pill busy ${filterAvailability === 'busy' ? 'active' : ''}`}
              onClick={() => setFilterAvailability('busy')}
            >
              Busy ({data?.counts.busy ?? 0})
            </button>
            <button
              type="button"
              className={`track-pill offline ${filterAvailability === 'offline' ? 'active' : ''}`}
              onClick={() => setFilterAvailability('offline')}
            >
              Offline ({data?.counts.offline ?? 0})
            </button>
          </div>

          <div className="tracking-search">
            <Search size={16} />
            <input
              type="text"
              placeholder="Filter by name, trade, location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="tracking-workers-list">
            {filteredWorkers.length > 0 ? (
              filteredWorkers.map((w) => (
                <div
                  key={w.id}
                  className={`worker-track-card ${selectedWorker?.id === w.id ? 'selected' : ''}`}
                  onClick={() => {
                    setSelectedWorker(w);
                    setSelectedRequest(null);
                    if (w.latitude != null && w.longitude != null) {
                      setMapCenter({ lat: Number(w.latitude), lng: Number(w.longitude) });
                    }
                  }}
                >
                  <div className="wtc-avatar">
                    {(w.name || 'Worker').slice(0, 2).toUpperCase()}
                    <span className={`status-indicator ${w.availability}`} />
                  </div>
                  <div className="wtc-info">
                    <div className="wtc-title">
                      <strong>{w.name}</strong>
                      <span className={`badge-avail ${w.availability}`}>
                        {w.availability.toUpperCase()}
                      </span>
                    </div>
                    <span className="wtc-category">{w.category} • ⭐ {w.rating}</span>
                    <small className="wtc-loc">
                      <MapPin size={12} /> {w.location_name || 'Location not specified'}
                    </small>
                    {w.current_job && (
                      <div className="wtc-active-job">
                        <Briefcase size={12} />
                        <span>Active Job: {w.current_job.service_category} (#{w.current_job.id})</span>
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-state-card">No workers match this filter.</div>
            )}
          </div>
        </aside>

        {/* Map & Visual Radar View */}
        <div className="admin-tracking-map-area admin-card">
          <div className="map-view-header">
            <div className="map-legend">
              <span className="legend-item"><span className="dot green" /> Available</span>
              <span className="legend-item"><span className="dot amber" /> Busy (Active Job)</span>
              <span className="legend-item"><span className="dot gray" /> Offline</span>
              <span className="legend-item"><span className="dot purple" /> Active Service Pin</span>
            </div>
            <div className="center-coords-label">
              Radar Center: {mapCenter.lat.toFixed(4)}, {mapCenter.lng.toFixed(4)}
            </div>
          </div>

          {/* Interactive Geographic Radar Canvas */}
          <div className="radar-canvas-container">
            <div className="radar-grid-bg" />
            <div className="radar-center-crosshair" />

            {/* Render Worker Pins */}
            {filteredWorkers.map((w, index) => {
              // Calculate relative offset from center for visual radar positioning
              const wLat = w.latitude != null ? Number(w.latitude) : mapCenter.lat + (index % 3 - 1) * 0.01;
              const wLng = w.longitude != null ? Number(w.longitude) : mapCenter.lng + (Math.floor(index / 3) - 1) * 0.01;
              const latDiff = (wLat - mapCenter.lat) * 2200;
              const lngDiff = (wLng - mapCenter.lng) * 2200;
              const top = 50 - latDiff;
              const left = 50 + lngDiff;
              const isSelected = selectedWorker?.id === w.id;

              return (
                <div
                  key={w.id}
                  className={`radar-marker worker ${w.availability} ${isSelected ? 'selected' : ''}`}
                  style={{
                    top: `${Math.max(10, Math.min(90, top))}%`,
                    left: `${Math.max(10, Math.min(90, left))}%`,
                  }}
                  onClick={() => {
                    setSelectedWorker(w);
                    setSelectedRequest(null);
                  }}
                  title={`${w.name} (${w.category}) - ${w.availability}`}
                >
                  <div className="marker-pin">
                    <Wrench size={14} />
                  </div>
                  <span className="marker-label">{w.name}</span>
                </div>
              );
            })}

            {/* Render Active Request Pins */}
            {data?.active_requests.map((r, index) => {
              const rLat = r.latitude != null ? Number(r.latitude) : mapCenter.lat;
              const rLng = r.longitude != null ? Number(r.longitude) : mapCenter.lng;
              const latDiff = (rLat - mapCenter.lat) * 2200;
              const lngDiff = (rLng - mapCenter.lng) * 2200;
              const top = 50 - latDiff;
              const left = 50 + lngDiff;
              const isSelected = selectedRequest?.id === r.id;

              return (
                <div
                  key={r.id}
                  className={`radar-marker request ${isSelected ? 'selected' : ''}`}
                  style={{
                    top: `${Math.max(10, Math.min(90, top))}%`,
                    left: `${Math.max(10, Math.min(90, left))}%`,
                  }}
                  onClick={() => {
                    setSelectedRequest(r);
                    setSelectedWorker(null);
                  }}
                  title={`Request #${r.id} - ${r.service_category}`}
                >
                  <div className="marker-pin request-pin">
                    <MapPin size={14} />
                  </div>
                  <span className="marker-label">Req #{r.id}</span>
                </div>
              );
            })}
          </div>

          {/* Selected Worker / Request Detail Overlay Card */}
          {selectedWorker && (
            <div className="tracking-detail-card">
              <div className="tdc-header">
                <div>
                  <span className="badge-avail">{selectedWorker.availability.toUpperCase()}</span>
                  <h3>{selectedWorker.name}</h3>
                  <p>{selectedWorker.category} • ₹{selectedWorker.price}/hr</p>
                </div>
                <button
                  type="button"
                  className="close-btn"
                  onClick={() => setSelectedWorker(null)}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="tdc-body">
                <div className="tdc-fact">
                  <MapPin size={15} />
                  <span><strong>Location:</strong> {selectedWorker.location_name}</span>
                </div>
                <div className="tdc-fact">
                  <Navigation size={15} />
                  <span><strong>Coordinates:</strong> {selectedWorker.latitude != null ? Number(selectedWorker.latitude).toFixed(6) : 'N/A'}, {selectedWorker.longitude != null ? Number(selectedWorker.longitude).toFixed(6) : 'N/A'}</span>
                </div>
                <div className="tdc-fact">
                  <Star size={15} />
                  <span><strong>Rating:</strong> {selectedWorker.rating} / 5 Stars</span>
                </div>
                <div className="tdc-fact">
                  <Phone size={15} />
                  <span><strong>Contact:</strong> {selectedWorker.phone_number || 'N/A'}</span>
                </div>

                {selectedWorker.current_job ? (
                  <div className="tdc-job-box">
                    <strong>Currently Assigned to Job #{selectedWorker.current_job.id}</strong>
                    <p>Service: {selectedWorker.current_job.service_category}</p>
                    <p>Customer: {selectedWorker.current_job.customer_name}</p>
                    <small>Destination: {selectedWorker.current_job.address}</small>
                  </div>
                ) : (
                  <div className="tdc-idle-box">
                    <CheckCircle2 size={16} />
                    <span>Worker is currently free and available for nearby dispatches.</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {selectedRequest && (
            <div className="tracking-detail-card">
              <div className="tdc-header">
                <div>
                  <span className="badge-avail request">ACTIVE SERVICE LOCATION</span>
                  <h3>Request #{selectedRequest.id}: {selectedRequest.service_category}</h3>
                  <p>Customer: {selectedRequest.customer_name}</p>
                </div>
                <button
                  type="button"
                  className="close-btn"
                  onClick={() => setSelectedRequest(null)}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="tdc-body">
                <div className="tdc-fact">
                  <MapPin size={15} />
                  <span><strong>Address:</strong> {selectedRequest.address}</span>
                </div>
                <div className="tdc-fact">
                  <Navigation size={15} />
                  <span><strong>Coordinates:</strong> {selectedRequest.latitude != null ? Number(selectedRequest.latitude).toFixed(6) : 'N/A'}, {selectedRequest.longitude != null ? Number(selectedRequest.longitude).toFixed(6) : 'N/A'}</span>
                </div>
                <div className="tdc-fact">
                  <Clock size={15} />
                  <span><strong>Status:</strong> {selectedRequest.status_display}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
