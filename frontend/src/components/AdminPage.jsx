import React, { useState, useEffect } from 'react';


const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
const API = `${API_BASE_URL}/api/admin`;

// ── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, color }) {
  return (
    <div className="admin-stat-card" style={{ borderTopColor: color }}>
      <div className="admin-stat-value" style={{ color }}>{value}</div>
      <div className="admin-stat-label">{label}</div>
      {sub && <div className="admin-stat-sub">{sub}</div>}
    </div>
  );
}

// ── Main AdminPage ────────────────────────────────────────────────────────────
export default function AdminPage({ onBack }) {
  // Auth
  const [token,    setToken]    = useState(() => sessionStorage.getItem('adminToken') || '');
  const [loggedIn, setLoggedIn] = useState(() => !!sessionStorage.getItem('adminToken'));
  const [loginEmail,    setLoginEmail]    = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError,    setLoginError]    = useState('');
  const [loginLoading,  setLoginLoading]  = useState(false);

  // Dashboard
  const [stats,   setStats]   = useState(null);
  const [pgList,  setPgList]  = useState([]);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [toast,   setToast]   = useState(null);

  // Sync controls
  const [syncCity, setSyncCity] = useState('Hyderabad');
  const [syncArea, setSyncArea] = useState('Ameerpet');
  const [syncing,  setSyncing]  = useState(false);

  // Search / filter
  const [searchTerm,    setSearchTerm]    = useState('');
  const [filterCity,    setFilterCity]    = useState('');
  const [filterType,    setFilterType]    = useState('');
  const [clearingMocks, setClearingMocks] = useState(false);

  const AREAS = {
    Hyderabad: ['Madhapur','Gachibowli','Hitech City','Kondapur','Banjara Hills','Jubilee Hills',
                'Kukatpally','Ameerpet','KPHB Colony','Miyapur','Financial District','Manikonda',
                'Begumpet','Secunderabad','Mehdipatnam','Nallagandla'],
    Bangalore: ['Koramangala','Indiranagar','HSR Layout','Whitefield','BTM Layout','Electronic City',
                'Marathahalli','Jayanagar','JP Nagar','Bellandur','Sarjapur Road','Hebbal',
                'Yelahanka','Rajajinagar','Malleshwaram','Domlur'],
  };

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Login ──────────────────────────────────────────────────────────────────
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginLoading(true); setLoginError('');
    try {
      const res  = await fetch(`${API}/login`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (data.status === 'success') {
        sessionStorage.setItem('adminToken', data.token);
        setToken(data.token);
        setLoggedIn(true);
      } else {
        setLoginError(data.message || 'Login failed.');
      }
    } catch {
      setLoginError('Cannot connect to backend. Make sure the server is running.');
    } finally {
      setLoginLoading(false);
    }
  };

  // ── Logout ─────────────────────────────────────────────────────────────────
  const handleLogout = async () => {
    await fetch(`${API}/logout`, { method: 'POST', headers: { 'X-Admin-Token': token } });
    sessionStorage.removeItem('adminToken');
    setToken(''); setLoggedIn(false);
  };

  // ── Load dashboard ─────────────────────────────────────────────────────────
  const loadDashboard = async () => {
    setLoading(true); setError('');
    try {
      const res  = await fetch(`${API}/dashboard`, { headers: { 'X-Admin-Token': token } });
      if (res.status === 401) { setLoggedIn(false); return; }
      const data = await res.json();
      setStats(data.stats);
      setPgList(data.pgs || []);
    } catch {
      setError('Failed to load dashboard data. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (loggedIn) loadDashboard(); }, [loggedIn]);

  // ── Delete PG ──────────────────────────────────────────────────────────────
  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      const res  = await fetch(`${API}/pgs/${id}`, { method: 'DELETE', headers: { 'X-Admin-Token': token } });
      const data = await res.json();
      if (data.status === 'success') {
        showToast(`Deleted "${name}" successfully.`);
        setPgList(prev => prev.filter(p => p.id !== id));
        setStats(prev => prev ? { ...prev, totalPgs: prev.totalPgs - 1 } : prev);
      } else {
        showToast(data.message || 'Delete failed.', 'error');
      }
    } catch {
      showToast('Network error during delete.', 'error');
    }
  };

  // ── Sync area ──────────────────────────────────────────────────────────────
  const handleSync = async () => {
    setSyncing(true);
    try {
      const res  = await fetch(
        `${API}/pgs/sync?city=${encodeURIComponent(syncCity)}&area=${encodeURIComponent(syncArea)}`,
        { method: 'POST', headers: { 'X-Admin-Token': token } }
      );
      const data = await res.json();
      if (data.status === 'success') {
        showToast(data.message);
        loadDashboard();
      } else {
        showToast(data.message || 'Sync failed.', 'error');
      }
    } catch {
      showToast('Sync network error.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  // ── Clear mocks ────────────────────────────────────────────────────────────
  const handleClearMocks = async () => {
    if (!window.confirm('Delete ALL mock/seeded PG listings? Real OSM listings will remain.')) return;
    setClearingMocks(true);
    try {
      const res  = await fetch(`${API}/pgs/clear-mocks`, { method: 'POST', headers: { 'X-Admin-Token': token } });
      const data = await res.json();
      showToast(data.message);
      loadDashboard();
    } catch {
      showToast('Clear mocks failed.', 'error');
    } finally {
      setClearingMocks(false);
    }
  };

  // ── Filtered list ──────────────────────────────────────────────────────────
  const filteredPgs = pgList.filter(pg => {
    const term = searchTerm.toLowerCase();
    const matchSearch = !term ||
      (pg.name && pg.name.toLowerCase().includes(term)) ||
      (pg.area && pg.area.toLowerCase().includes(term)) ||
      (pg.city && pg.city.toLowerCase().includes(term));
    const matchCity = !filterCity || pg.city === filterCity;
    const matchType = !filterType || pg.pgType === filterType;
    return matchSearch && matchCity && matchType;
  });

  const isMock = (pg) => pg.placeId && (pg.placeId.startsWith('seed-initial-') || pg.placeId.startsWith('osm-mock-'));

  // ══════════════════════════════════════════════════════════════════════════
  // LOGIN SCREEN
  // ══════════════════════════════════════════════════════════════════════════
  if (!loggedIn) {
    return (
      <div className="admin-login-wrap">
        <div className="admin-login-card">
          <button className="admin-back-btn" onClick={onBack}>
            ← Back to App
          </button>

          <div className="admin-login-logo">
            <div className="logo-icon" style={{ width: 52, height: 52, fontSize: '1.1rem', margin: '0 auto' }}>PG</div>
          </div>
          <h1 className="admin-login-title">Admin Portal</h1>
          <p className="admin-login-sub">Sign in with your admin credentials to manage listings</p>

          <form className="admin-login-form" onSubmit={handleLogin}>
            <div className="form-group">
              <label htmlFor="adm-email">Email</label>
              <input
                id="adm-email"
                type="email"
                placeholder="admin@pgfind.com"
                value={loginEmail}
                onChange={e => setLoginEmail(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div className="form-group">
              <label htmlFor="adm-pass">Password</label>
              <input
                id="adm-pass"
                type="password"
                placeholder="••••••••"
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                required
              />
            </div>
            {loginError && <div className="auth-error">{loginError}</div>}
            <button type="submit" className="btn btn-primary btn-full" disabled={loginLoading}>
              {loginLoading ? 'Signing in...' : '🔐 Sign In as Admin'}
            </button>
          </form>

          <div className="admin-login-hint">
            <p>Default credentials: <code>admin@pgfind.com</code> / <code>admin@123</code></p>
            <p style={{ marginTop: '0.25rem', fontSize: '0.75rem', opacity: 0.6 }}>Change in <code>application.properties</code> before production.</p>
          </div>
        </div>
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // DASHBOARD
  // ══════════════════════════════════════════════════════════════════════════
  return (
    <div className="admin-page">

      {/* Header */}
      <header className="admin-header">
        <div className="admin-header-left">
          <button className="admin-back-btn" onClick={onBack}>← Back</button>
          <div className="logo-icon" style={{ width: 36, height: 36, fontSize: '0.85rem' }}>PG</div>
          <div>
            <h1 className="admin-title">Admin Dashboard</h1>
            <p className="admin-subtitle">PG Find Management Portal</p>
          </div>
        </div>
        <div className="admin-header-right">
          <button className="btn btn-secondary" onClick={loadDashboard} title="Refresh data">
            🔄 Refresh
          </button>
          <button className="btn btn-ghost-sm" style={{ borderRadius: '8px', padding: '0.5rem 1rem' }} onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </header>

      <div className="admin-content">

        {/* Stats */}
        {stats && (
          <div className="admin-stats-grid">
            <StatCard label="Total Listings"     value={stats.totalPgs}      color="#6366f1" />
            <StatCard label="Real (OSM) Listings" value={stats.realPgs}      color="#10b981" sub={`${stats.areasWithReal} / ${stats.totalAreas} areas covered`} />
            <StatCard label="Mock / Seeded"       value={stats.mockPgs}      color="#f59e0b" />
            <StatCard label="Hyderabad PGs"       value={stats.byCity?.Hyderabad || 0} color="#a78bfa" />
            <StatCard label="Bangalore PGs"       value={stats.byCity?.Bangalore || 0} color="#38bdf8" />
            <StatCard label="Coliving"            value={stats.byType?.Coliving || 0} color="#34d399" />
            <StatCard label="Boys PG"             value={stats.byType?.Boys || 0}     color="#60a5fa" />
            <StatCard label="Girls PG"            value={stats.byType?.Girls || 0}    color="#f472b6" />
          </div>
        )}

        {/* Sync Control Panel */}
        <div className="admin-panel">
          <h2 className="admin-panel-title">🗺️ Sync Real Listings from OpenStreetMap</h2>
          <div className="admin-sync-row">
            <div className="form-group" style={{ flex: 1 }}>
              <label>City</label>
              <select value={syncCity} onChange={e => { setSyncCity(e.target.value); setSyncArea(AREAS[e.target.value]?.[0] || ''); }}>
                {Object.keys(AREAS).map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ flex: 2 }}>
              <label>Area</label>
              <select value={syncArea} onChange={e => setSyncArea(e.target.value)}>
                {(AREAS[syncCity] || []).map(a => <option key={a}>{a}</option>)}
              </select>
            </div>
            <button className="btn btn-primary" style={{ alignSelf: 'flex-end' }} onClick={handleSync} disabled={syncing}>
              {syncing ? '⏳ Syncing...' : '⚡ Sync Area'}
            </button>
            <button className="btn btn-secondary" style={{ alignSelf: 'flex-end', background: 'rgba(239,68,68,0.1)', borderColor: 'rgba(239,68,68,0.4)', color: '#fca5a5' }}
              onClick={handleClearMocks} disabled={clearingMocks}>
              {clearingMocks ? 'Clearing...' : '🗑️ Clear Mocks'}
            </button>
          </div>
        </div>

        {/* PG Table */}
        <div className="admin-panel">
          <div className="admin-table-header">
            <h2 className="admin-panel-title">📋 All PG Listings ({filteredPgs.length})</h2>
            <div className="admin-table-filters">
              <input
                type="text"
                placeholder="Search by name, area, city..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="admin-search-input"
              />
              <select value={filterCity} onChange={e => setFilterCity(e.target.value)}>
                <option value="">All Cities</option>
                <option>Hyderabad</option>
                <option>Bangalore</option>
              </select>
              <select value={filterType} onChange={e => setFilterType(e.target.value)}>
                <option value="">All Types</option>
                <option>Coliving</option>
                <option>Boys</option>
                <option>Girls</option>
              </select>
            </div>
          </div>

          {error && <div className="auth-error">{error}</div>}

          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              Loading listings...
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Name</th>
                    <th>City</th>
                    <th>Area</th>
                    <th>Type</th>
                    <th>Price / mo</th>
                    <th>Rating</th>
                    <th>Source</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPgs.length === 0 ? (
                    <tr><td colSpan="9" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                      No listings found.
                    </td></tr>
                  ) : filteredPgs.map((pg, idx) => (
                    <tr key={pg.id} className={isMock(pg) ? 'admin-row-mock' : 'admin-row-real'}>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{idx + 1}</td>
                      <td>
                        <div className="admin-pg-name">{pg.name}</div>
                        <div className="admin-pg-address">{pg.address}</div>
                      </td>
                      <td><span className="admin-city-badge">{pg.city}</span></td>
                      <td style={{ color: 'var(--text-sub)', fontSize: '0.88rem' }}>{pg.area}</td>
                      <td>
                        <span className={`pg-card-badge ${(pg.pgType || '').toLowerCase()}`} style={{ fontSize: '0.72rem' }}>
                          {pg.pgType}
                        </span>
                      </td>
                      <td style={{ fontWeight: 700, color: 'white' }}>
                        ₹{pg.startingPrice?.toLocaleString('en-IN') || '—'}
                      </td>
                      <td>
                        <span style={{ color: '#fbbf24', fontWeight: 700 }}>★ {pg.rating?.toFixed(1) || '—'}</span>
                      </td>
                      <td>
                        <span className={`admin-source-tag ${isMock(pg) ? 'mock' : 'real'}`}>
                          {isMock(pg) ? '🟡 Mock' : '🟢 OSM'}
                        </span>
                      </td>
                      <td>
                        <button
                          className="admin-delete-btn"
                          onClick={() => handleDelete(pg.id, pg.name)}
                          title="Delete this listing"
                        >
                          🗑️ Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`toast ${toast.type}`}>
          <span>{toast.type === 'success' ? '✅' : '❌'}</span>
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  );
}
