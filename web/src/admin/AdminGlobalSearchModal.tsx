import { Briefcase, LifeBuoy, Loader2, MapPin, Search, User, Wrench, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import type { AdminSearchResult } from '../types';

type AdminGlobalSearchModalProps = {
  token: string;
  isOpen: boolean;
  onClose: () => void;
};

export function AdminGlobalSearchModal({ token, isOpen, onClose }: AdminGlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<AdminSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setResults([]);
      return;
    }

    const timer = setTimeout(() => {
      if (query.trim().length >= 2) {
        setLoading(true);
        api
          .adminGlobalSearch(token, query.trim())
          .then((res) => setResults(res.results))
          .catch(() => setResults([]))
          .finally(() => setLoading(false));
      } else {
        setResults([]);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [isOpen, query, token]);

  if (!isOpen) return null;

  function handleSelect(item: AdminSearchResult) {
    onClose();
    navigate(item.link);
  }

  function getIcon(type: AdminSearchResult['type']) {
    switch (type) {
      case 'user':
        return <User size={18} className="search-res-icon user" />;
      case 'worker':
        return <Wrench size={18} className="search-res-icon worker" />;
      case 'request':
        return <Briefcase size={18} className="search-res-icon request" />;
      case 'ticket':
        return <LifeBuoy size={18} className="search-res-icon ticket" />;
      default:
        return <Search size={18} />;
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className="admin-search-modal"
        role="dialog"
        aria-modal="true"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="admin-search-input-wrap">
          <Search size={20} className="search-icon" />
          <input
            autoFocus
            type="text"
            placeholder="Search across users, workers, requests, tickets by name, ID, phone..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {loading && <Loader2 size={18} className="animate-spin search-loader" />}
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close search">
            <X size={18} />
          </button>
        </div>

        <div className="admin-search-results">
          {query.trim().length < 2 ? (
            <div className="search-hint">Type at least 2 characters to search...</div>
          ) : results.length > 0 ? (
            <div className="search-result-list">
              {results.map((item) => (
                <button
                  type="button"
                  key={`${item.type}-${item.id}`}
                  className="search-result-item"
                  onClick={() => handleSelect(item)}
                >
                  <div className="res-icon-wrap">{getIcon(item.type)}</div>
                  <div className="res-info">
                    <strong>{item.title}</strong>
                    <span>{item.subtitle}</span>
                  </div>
                  <span className="res-badge">{item.type}</span>
                </button>
              ))}
            </div>
          ) : !loading ? (
            <div className="search-empty">No matching records found for "{query}".</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
