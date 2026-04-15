import React, { useState } from 'react';
import { ShieldAlert, Eye, EyeOff, Lock, User } from 'lucide-react';
import type { UserRole } from '../types';

interface LoginPageProps {
  onLogin: (role: UserRole) => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    await new Promise(resolve => setTimeout(resolve, 600)); // Simulate auth delay

    if (username === 'admin' && password === 'adm123') {
      onLogin('admin');
    } else if (username === 'brigada' && password === 'bri123') {
      onLogin('brigada');
    } else if (username !== '' || password !== '') {
      setError('Credenciales incorrectas. Inténtalo de nuevo.');
    }
    setIsLoading(false);
  };

  return (
    <div className="login-fullscreen">
      <div className="login-bg-map" />
      <div className="login-overlay" />

      <div className="login-container">
        {/* Left Panel - Branding */}
        <div className="login-brand-panel">
          <div className="login-brand-content">
            <div className="login-logo">
              <ShieldAlert size={48} />
            </div>
            <h1>SART-JUNIN</h1>
            <p>Sistema de Alerta y Respuesta Temprana</p>
            <p className="region-label">Región Junín · Perú</p>

            <div className="login-stats">
              <div className="ls-item">
                <span className="ls-value">24/7</span>
                <span className="ls-label">Monitoreo continuo</span>
              </div>
              <div className="ls-divider" />
              <div className="ls-item">
                <span className="ls-value">15+</span>
                <span className="ls-label">Zonas activas</span>
              </div>
              <div className="ls-divider" />
              <div className="ls-item">
                <span className="ls-value">IGP</span>
                <span className="ls-label">Integrado</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel - Login Form */}
        <div className="login-form-panel">
          <div className="login-form-box">
            <h2>Bienvenido</h2>
            <p className="login-subtitle">Ingresa tus credenciales para acceder al sistema</p>

            <form onSubmit={handleSubmit} className="login-form">
              <div className="login-input-group">
                <label>Usuario</label>
                <div className="input-icon-wrapper">
                  <User size={18} className="input-icon" />
                  <input
                    type="text"
                    placeholder="Usuario"
                    value={username}
                    onChange={e => { setUsername(e.target.value); setError(''); }}
                    autoFocus
                  />
                </div>
              </div>

              <div className="login-input-group">
                <label>Contraseña</label>
                <div className="input-icon-wrapper">
                  <Lock size={18} className="input-icon" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={e => { setPassword(e.target.value); setError(''); }}
                  />
                  <button type="button" className="toggle-password" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {error && <div className="login-error">{error}</div>}

              <button type="submit" className="login-btn-primary" disabled={isLoading}>
                {isLoading ? <span className="btn-spinner" /> : 'Iniciar Sesión'}
              </button>
            </form>

            <div className="login-divider">
              <span>o continuar como</span>
            </div>

            <button className="login-btn-citizen" onClick={() => onLogin('citizen')}>
              Acceso Ciudadano (Sin contraseña)
            </button>

            <p className="login-footer">
              Portal oficial del Gobierno Regional Junín · COER
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
