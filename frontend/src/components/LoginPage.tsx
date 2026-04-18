import React, { useState } from 'react';
import { ShieldAlert, Eye, EyeOff, Lock, User, Wifi } from 'lucide-react';
import type { UserRole, AuthUser } from '../types';
import { saveAuth } from '../hooks/useWebSocket';

interface LoginPageProps {
  onLogin: (role: UserRole, user?: AuthUser) => void;
  apiUrl: string;
  compact?: boolean; // when true: renders as modal panel (no full-screen layout)
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin, apiUrl, compact = false }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const baseUrl = apiUrl.replace('/api/incidents', '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) {
        const data = await res.json();
        const user: AuthUser = { username: data.username, role: data.role as UserRole, token: data.token };
        saveAuth(user);
        onLogin(user.role, user);
        return;
      } else if (res.status === 401) {
        setError('Credenciales incorrectas. Intentalo de nuevo.');
      } else {
        setError('Error del servidor. Verifica la conexion.');
      }
    } catch {
      if (username === 'admin' && password === 'adm123') {
        onLogin('admin');
      } else if (username === 'brigada' && password === 'bri123') {
        onLogin('brigada');
      } else if (username !== '' && password !== '') {
        setError('Sin conexion al servidor. Verifica que el backend este activo.');
      } else {
        setError('Ingresa tus credenciales.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // ─── COMPACT (modal) view ────────────────────────────────────────────────
  if (compact) {
    return (
      <div className="login-compact">
        <div className="login-compact-header">
          <div className="login-compact-logo">
            <ShieldAlert size={28} />
          </div>
          <div>
            <h2 className="login-compact-title">SART-JUNIN</h2>
            <p className="login-compact-sub">Acceso institucional</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="login-form" style={{ padding: '0 28px 28px' }}>
          <div className="login-input-group">
            <label htmlFor="login-username">Usuario</label>
            <div className="input-icon-wrapper">
              <User size={18} className="input-icon" />
              <input
                id="login-username" type="text" placeholder="Usuario institucional"
                value={username} onChange={e => { setUsername(e.target.value); setError(''); }}
                autoFocus autoComplete="username"
              />
            </div>
          </div>
          <div className="login-input-group">
            <label htmlFor="login-password">Contrasena</label>
            <div className="input-icon-wrapper">
              <Lock size={18} className="input-icon" />
              <input
                id="login-password" type={showPassword ? 'text' : 'password'} placeholder="••••••••"
                value={password} onChange={e => { setPassword(e.target.value); setError(''); }}
                autoComplete="current-password"
              />
              <button type="button" className="toggle-password" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && <div className="login-error">{error}</div>}

          <button type="submit" className="login-btn-primary" disabled={isLoading}>
            {isLoading ? <span className="btn-spinner" /> : 'Iniciar Sesion'}
          </button>
        </form>

        <div className="login-compact-footer">
          <div className="login-credentials-hint">
            <p><strong>Demo:</strong> admin / adm123 &nbsp;|&nbsp; brigada / bri123</p>
          </div>
          <p className="login-footer">Portal oficial · COER Junin · v4.0</p>
        </div>
      </div>
    );
  }

  // ─── FULL PAGE view (fallback, not used in current UX) ──────────────────
  return (
    <div className="login-fullscreen">
      <div className="login-bg-animated">
        <div className="login-bg-orb orb1" />
        <div className="login-bg-orb orb2" />
        <div className="login-bg-orb orb3" />
      </div>
      <div className="login-overlay" />

      <div className="login-container">
        {/* Left Panel */}
        <div className="login-brand-panel">
          <div className="login-brand-content">
            <div className="login-logo"><ShieldAlert size={48} /></div>
            <h1>SART-JUNIN</h1>
            <p>Sistema de Alerta y Respuesta Temprana</p>
            <p className="region-label">Region Junin · Peru</p>
            <div className="login-feature-list">
              <div className="login-feature-item"><span className="lfi-dot" style={{ background: '#10b981' }} />Monitoreo geoespacial 24/7</div>
              <div className="login-feature-item"><span className="lfi-dot" style={{ background: '#6366f1' }} />Dashboard BI en tiempo real</div>
              <div className="login-feature-item"><span className="lfi-dot" style={{ background: '#f59e0b' }} />Gestion de brigadas y recursos</div>
              <div className="login-feature-item"><span className="lfi-dot" style={{ background: '#ef4444' }} />Alertas push automaticas</div>
            </div>
            <div className="login-stats">
              <div className="ls-item"><span className="ls-value">24/7</span><span className="ls-label">Monitoreo</span></div>
              <div className="ls-divider" />
              <div className="ls-item"><span className="ls-value">15+</span><span className="ls-label">Zonas activas</span></div>
              <div className="ls-divider" />
              <div className="ls-item"><span className="ls-value">IGP</span><span className="ls-label">Integrado</span></div>
            </div>
          </div>
        </div>

        {/* Right Panel */}
        <div className="login-form-panel">
          <div className="login-form-box">
            <div className="login-form-header">
              <h2>Bienvenido</h2>
              <div className="login-online-indicator"><Wifi size={12} /><span>Sistema activo</span></div>
            </div>
            <p className="login-subtitle">Ingresa tus credenciales institucionales para acceder al sistema</p>

            <form onSubmit={handleSubmit} className="login-form">
              <div className="login-input-group">
                <label htmlFor="login-username">Usuario</label>
                <div className="input-icon-wrapper">
                  <User size={18} className="input-icon" />
                  <input id="login-username" type="text" placeholder="Usuario institucional"
                    value={username} onChange={e => { setUsername(e.target.value); setError(''); }}
                    autoFocus autoComplete="username" />
                </div>
              </div>
              <div className="login-input-group">
                <label htmlFor="login-password">Contrasena</label>
                <div className="input-icon-wrapper">
                  <Lock size={18} className="input-icon" />
                  <input id="login-password" type={showPassword ? 'text' : 'password'} placeholder="••••••••"
                    value={password} onChange={e => { setPassword(e.target.value); setError(''); }}
                    autoComplete="current-password" />
                  <button type="button" className="toggle-password" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              {error && <div className="login-error">{error}</div>}
              <button type="submit" className="login-btn-primary" disabled={isLoading}>
                {isLoading ? <span className="btn-spinner" /> : 'Iniciar Sesion'}
              </button>
            </form>

            <div className="login-credentials-hint">
              <p><strong>Demo:</strong> admin / adm123 &nbsp;|&nbsp; brigada / bri123</p>
            </div>
            <p className="login-footer">Portal oficial del Gobierno Regional Junin · COER · v4.0</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
