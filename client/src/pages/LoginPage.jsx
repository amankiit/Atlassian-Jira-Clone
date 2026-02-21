import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { JiraIcon } from '../components/Icons';
import ThemeToggleButton from '../components/ThemeToggleButton';

const LoginPage = () => {
  const { login, isAuthenticated, apiErrorMessage } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/projects" replace />;
  }

  const onSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      await login(form);
      const redirectPath = location.state?.from?.pathname || '/projects';
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page jira-auth-page">
      <div className="auth-theme-toggle">
        <ThemeToggleButton />
      </div>
      <div className="auth-card jira-auth-card">
        <div className="jira-auth-brand">
          <span className="jira-auth-icon"><JiraIcon className="icon-lg" /></span>
          <div>
            <h1>Log in</h1>
            <p>Use your Atlassian-style workspace account.</p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="auth-form">
          <label>
            Email address
            <input
              type="email"
              value={form.email}
              onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={form.password}
              onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
              required
            />
          </label>

          {error ? <div className="form-error">{error}</div> : null}

          <button type="submit" className="primary-btn" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Continue'}
          </button>
        </form>

        <div className="auth-footer">
          Don&apos;t have an account? <Link to="/register">Sign up</Link>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
