import { ArrowLeft, Lock, ShieldCheck, User } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import type { AuthResponse } from '../types';

type AdminLoginProps = {
  onAuthenticated: (result: AuthResponse) => void;
};

export function AdminLogin({ onAuthenticated }: AdminLoginProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const username = String(form.get('username') || '').trim();
    const password = String(form.get('password') || '');

    if (!username || !password) {
      setError('Please provide both username/email and password.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const result = await api.adminLogin(username, password);
      onAuthenticated(result);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Login failed. Please check your credentials and administrative privileges.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-login-layout">
      <div className="admin-login-card">
        <div className="admin-login-header">
          <div className="admin-badge-icon">
            <ShieldCheck size={32} />
          </div>
          <h1>WorkersBridge Admin</h1>
          <p>Secure Portal for Platform Operations & Governance</p>
        </div>

        {error && <div className="toast error admin-login-error">{error}</div>}

        <form className="form-stack" onSubmit={handleSubmit}>
          <label className="field">
            <span>Admin Username or Email</span>
            <div className="input-wrap">
              <User size={18} />
              <input
                name="username"
                type="text"
                placeholder="superuser / admin email"
                autoComplete="username"
                required
                disabled={loading}
              />
            </div>
          </label>

          <label className="field">
            <span>Password</span>
            <div className="input-wrap">
              <Lock size={18} />
              <input
                name="password"
                type="password"
                placeholder="••••••••••••"
                autoComplete="current-password"
                required
                disabled={loading}
              />
            </div>
          </label>

          <button className="primary-action admin-login-btn" disabled={loading}>
            {loading ? 'Authenticating...' : 'Sign In to Admin Portal'}
          </button>
        </form>

        <div className="admin-login-footer">
          <Link to="/" className="back-link">
            <ArrowLeft size={16} /> Return to WorkersBridge App
          </Link>
          <small>Authorized administrator access only. All actions are audited.</small>
        </div>
      </div>
    </div>
  );
}
