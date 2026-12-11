import {
  Activity,
  BarChart3,
  CalendarDays,
  Gauge,
  LifeBuoy,
  LogOut,
  MapPin,
  Menu,
  Radio,
  Search,
  ShieldCheck,
  UserRound,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import type { User } from '../types';
import { AdminGlobalSearchModal } from './AdminGlobalSearchModal';

type AdminLayoutProps = {
  user: User;
  token: string;
  onLogout: () => void;
};

export function AdminLayout({ user, token, onLogout }: AdminLayoutProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  function handleLogout() {
    onLogout();
    navigate('/admin/login');
  }

  return (
    <div className="admin-layout">
      <AdminGlobalSearchModal
        token={token}
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
      />

      {/* Mobile Menu Backdrop */}
      {mobileMenuOpen && (
        <div
          className="admin-mobile-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          role="presentation"
        />
      )}

      {/* Admin Sidebar */}
      <aside className={`admin-sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="admin-brand">
          <div className="admin-logo-mark">
            <ShieldCheck size={24} />
          </div>
          <div className="admin-brand-text">
            <strong>WorkersBridge</strong>
            <span>Admin Operations</span>
          </div>
          <button
            type="button"
            className="admin-close-mobile-btn"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="admin-nav" onClick={() => setMobileMenuOpen(false)}>
          <div className="nav-section-label">CORE GOVERNANCE</div>
          <AdminNavLink to="/admin/dashboard" icon={<Gauge size={18} />} label="Dashboard" />
          <AdminNavLink to="/admin/requests" icon={<CalendarDays size={18} />} label="Requests / Jobs" />
          <AdminNavLink to="/admin/tracking" icon={<Radio size={18} />} label="Live Tracking" />

          <div className="nav-section-label">DIRECTORY & SUPPORT</div>
          <AdminNavLink to="/admin/users" icon={<Users size={18} />} label="Users" />
          <AdminNavLink to="/admin/workers" icon={<Wrench size={18} />} label="Workers" />
          <AdminNavLink to="/admin/tickets" icon={<LifeBuoy size={18} />} label="Support Tickets" />

          <div className="nav-section-label">INTELLIGENCE & AUDIT</div>
          <AdminNavLink to="/admin/analytics" icon={<BarChart3 size={18} />} label="Analytics" />
          <AdminNavLink to="/admin/performance" icon={<Activity size={18} />} label="Performance / SLA" />
          <AdminNavLink to="/admin/activity-logs" icon={<ShieldCheck size={18} />} label="Activity Logs" />
        </nav>

        <div className="admin-sidebar-footer">
          <div className="admin-user-pill">
            <div className="admin-avatar">
              {user.username.slice(0, 2).toUpperCase()}
            </div>
            <div className="admin-user-meta">
              <strong>{user.username}</strong>
              <small>Administrator</small>
            </div>
          </div>
          <button type="button" className="admin-logout-btn" onClick={handleLogout}>
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="admin-main">
        {/* Admin Topbar */}
        <header className="admin-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="admin-hamburger"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open sidebar menu"
            >
              <Menu size={22} />
            </button>
            <button
              type="button"
              className="admin-global-search-trigger"
              onClick={() => setSearchOpen(true)}
            >
              <Search size={16} />
              <span>Search platform records... (Press / to search)</span>
              <kbd>/</kbd>
            </button>
          </div>

          <div className="topbar-right">
            <div className="platform-status-badge">
              <span className="live-pulse" />
              <span>System Online</span>
            </div>
            <div className="admin-profile-quick">
              <span className="badge-role">SUPERUSER</span>
              <strong>{user.username}</strong>
            </div>
          </div>
        </header>

        {/* Page View Container */}
        <main className="admin-page-container">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function AdminNavLink({ to, icon, label }: { to: string; icon: ReactNode; label: string }) {
  return (
    <NavLink to={to} className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}>
      {icon}
      <span>{label}</span>
    </NavLink>
  );
}
