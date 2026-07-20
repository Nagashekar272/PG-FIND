import React, { useState, useEffect } from 'react';
import AddPgForm from './AddPgForm';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export default function OwnerPage({ onBack }) {
  // Auth states
  const [token, setToken] = useState(localStorage.getItem('ownerToken') || null);
  const [ownerEmail, setOwnerEmail] = useState(localStorage.getItem('ownerEmail') || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Listing states
  const [myPgs, setMyPgs] = useState([]);
  const [loadingListings, setLoadingListings] = useState(false);
  const [listingsError, setListingsError] = useState('');
  const [isAddingPg, setIsAddingPg] = useState(false);
  const [toast, setToast] = useState(null);

  // Load listings on mount or when token/email changes
  useEffect(() => {
    if (token && ownerEmail) {
      fetchMyPgs(ownerEmail);
    } else {
      setMyPgs([]);
    }
  }, [token, ownerEmail]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Fetch listings for this owner
  const fetchMyPgs = async (targetEmail) => {
    setLoadingListings(true);
    setListingsError('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/pgs`);
      if (!res.ok) throw new Error('Failed to fetch PGs');
      const allPgs = await res.json();
      // Filter PGs by contact email
      const filtered = allPgs.filter(pg => 
        pg.contactEmail && pg.contactEmail.toLowerCase() === targetEmail.toLowerCase()
      );
      setMyPgs(filtered);
    } catch (err) {
      console.error(err);
      setListingsError('Failed to load your listings. Please refresh.');
    } finally {
      setLoadingListings(false);
    }
  };

  // Login handler using backend API
  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/owner/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Login failed.');
      }
      
      localStorage.setItem('ownerToken', data.token);
      localStorage.setItem('ownerEmail', data.email);
      setToken(data.token);
      setOwnerEmail(data.email);
      showToast('Signed in successfully!', 'success');
    } catch (err) {
      setAuthError(err.message || 'Invalid email or password. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Register handler using backend API
  const handleRegister = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/owner/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Registration failed.');
      }
      
      showToast('Account created successfully! Please sign in.', 'success');
      setIsRegistering(false);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setAuthError(err.message || 'Registration failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Sign out handler using backend API
  const handleSignOut = async () => {
    try {
      await fetch(`${API_BASE_URL}/api/owner/logout`, {
        method: 'POST',
        headers: { 'X-Owner-Token': token || '' }
      });
    } catch (err) {
      console.warn('Backend logout failed', err);
    }
    localStorage.removeItem('ownerToken');
    localStorage.removeItem('ownerEmail');
    setToken(null);
    setOwnerEmail('');
    showToast('Signed out successfully.', 'success');
  };

  // Submit new PG
  const handleAddPgSubmit = async (newPgData) => {
    // Inject owner email
    const pgDataWithOwner = {
      ...newPgData,
      contactEmail: ownerEmail
    };

    try {
      const res = await fetch(`${API_BASE_URL}/api/pgs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pgDataWithOwner)
      });
      if (!res.ok) throw new Error('Failed to add PG');
      const saved = await res.json();
      showToast(`Listed "${saved.name}" successfully!`, 'success');
      setIsAddingPg(false);
      fetchMyPgs(ownerEmail);
    } catch (err) {
      showToast('Error listing property. Please try again.', 'error');
    }
  };

  // Delete PG handler
  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to remove the listing "${name}"?`)) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/pgs/${id}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Delete failed');
      showToast('Listing removed successfully.', 'success');
      setMyPgs(prev => prev.filter(p => p.id !== id));
    } catch (err) {
      showToast('Error deleting listing.', 'error');
    }
  };

  // ─── LOGIN / REGISTER VIEW ───
  if (!token) {
    return (
      <div className="admin-login-wrap">
        <div className="admin-login-card">
          <button className="admin-back-btn" onClick={onBack}>
            ← Back to App
          </button>

          <div className="admin-login-logo">
            <div className="logo-icon" style={{ width: 52, height: 52, fontSize: '1.1rem', margin: '0 auto', background: 'linear-gradient(135deg, #10b981, #059669)' }}>PG</div>
          </div>
          <h1 className="admin-login-title">PG Owners Portal</h1>
          <p className="admin-login-sub">
            {isRegistering ? 'Register to list and manage your PGs' : 'Sign in to manage your listed PG accommodations'}
          </p>

          <form className="admin-login-form" onSubmit={isRegistering ? handleRegister : handleLogin}>
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="owner@email.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoFocus
              />
            </div>
            
            <div className="form-group">
              <label>Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  style={{ paddingRight: '40px', width: '100%' }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-muted)'
                  }}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                      <line x1="1" y1="1" x2="23" y2="23"></line>
                    </svg>
                  ) : (
                    <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                      <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {isRegistering && (
              <div className="form-group">
                <label>Confirm Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    style={{ paddingRight: '40px', width: '100%' }}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--text-muted)'
                    }}
                    title={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? (
                      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                        <line x1="1" y1="1" x2="23" y2="23"></line>
                      </svg>
                    ) : (
                      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            )}

            {authError && <div className="auth-error">{authError}</div>}
            <button type="submit" className="btn btn-primary btn-full" style={{ background: 'linear-gradient(135deg, #10b981, #059669)', border: 'none' }} disabled={authLoading}>
              {authLoading ? 'Processing...' : isRegistering ? 'Create Account & Continue' : 'Sign In as PG Owner'}
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
            <button 
              className="btn-link" 
              style={{ background: 'none', border: 'none', color: '#10b981', cursor: 'pointer', fontSize: '0.9rem', textDecoration: 'underline' }}
              onClick={() => {
                setIsRegistering(!isRegistering);
                setAuthError('');
                setPassword('');
                setConfirmPassword('');
                setShowPassword(false);
                setShowConfirmPassword(false);
              }}
            >
              {isRegistering ? 'Already have an account? Sign In' : "Don't have an owner account? Register"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── ADD PG FORM VIEW ───
  if (isAddingPg) {
    return (
      <div className="admin-page">
        <header className="admin-header" style={{ background: 'rgba(16, 185, 129, 0.95)' }}>
          <div className="admin-header-left">
            <button className="admin-back-btn" style={{ marginBottom: 0 }} onClick={() => setIsAddingPg(false)}>← Cancel</button>
            <h1 className="admin-title">List Your PG Accommodation</h1>
          </div>
        </header>
        <div style={{ maxWidth: '800px', margin: '2rem auto', padding: '0 1.5rem' }}>
          <AddPgForm onSubmit={handleAddPgSubmit} onCancel={() => setIsAddingPg(false)} />
        </div>
      </div>
    );
  }

  // ─── LISTINGS DASHBOARD VIEW ───
  return (
    <div className="admin-page">
      <header className="admin-header" style={{ background: 'rgba(16, 185, 129, 0.95)' }}>
        <div className="admin-header-left">
          <button className="admin-back-btn" style={{ marginBottom: 0 }} onClick={onBack}>← Back</button>
          <div className="logo-icon" style={{ width: 36, height: 36, fontSize: '0.85rem', background: '#059669' }}>PG</div>
          <div>
            <h1 className="admin-title">PG Owners Portal</h1>
            <p className="admin-subtitle">Logged in as {ownerEmail}</p>
          </div>
        </div>
        <div className="admin-header-right">
          <button className="btn btn-secondary" onClick={() => fetchMyPgs(ownerEmail)}>
            🔄 Refresh
          </button>
          <button className="btn btn-primary" style={{ background: '#059669', borderColor: '#047857' }} onClick={() => setIsAddingPg(true)}>
            ➕ List New PG
          </button>
          <button className="btn btn-ghost-sm" style={{ color: '#fca5a5' }} onClick={handleSignOut}>
            Sign Out
          </button>
        </div>
      </header>

      <div className="admin-content">
        <div className="admin-panel">
          <h2 className="admin-panel-title">Your PG Listings ({myPgs.length})</h2>
          
          {listingsError && <div className="auth-error">{listingsError}</div>}
          
          {loadingListings ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              Loading listings...
            </div>
          ) : myPgs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-muted)' }}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ marginBottom: '1rem', opacity: 0.5 }}>
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                <polyline points="9 22 9 12 15 12 15 22"/>
              </svg>
              <h3>No Listings Found</h3>
              <p style={{ marginTop: '0.5rem' }}>You haven't listed any properties yet. Click "List New PG" to get started.</p>
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Name</th>
                    <th>City / Area</th>
                    <th>Type</th>
                    <th>Starting Price</th>
                    <th>Contact</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {myPgs.map((pg, idx) => (
                    <tr key={pg.id}>
                      <td style={{ color: 'var(--text-muted)' }}>{idx + 1}</td>
                      <td>
                        <div className="admin-pg-name">{pg.name}</div>
                        <div className="admin-pg-address">{pg.address}</div>
                      </td>
                      <td>
                        <span className="admin-city-badge" style={{ color: '#10b981', background: 'rgba(16,185,129,0.1)', borderColor: 'rgba(16,185,129,0.2)' }}>
                          {pg.city}
                        </span>
                        <div style={{ fontSize: '0.75rem', marginTop: '0.2rem', color: 'var(--text-muted)' }}>{pg.area}</div>
                      </td>
                      <td>
                        <span className={`pg-card-badge ${(pg.pgType || '').toLowerCase()}`}>
                          {pg.pgType}
                        </span>
                      </td>
                      <td style={{ fontWeight: 'bold', color: '#10b981' }}>
                        ₹{pg.startingPrice?.toLocaleString('en-IN')}
                      </td>
                      <td>
                        <div style={{ fontSize: '0.85rem' }}>{pg.contactNumber}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{pg.contactEmail}</div>
                      </td>
                      <td>
                        <button 
                          className="admin-delete-btn"
                          onClick={() => handleDelete(pg.id, pg.name)}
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

      {toast && (
        <div className={`toast ${toast.type}`}>
          <span>{toast.type === 'success' ? '✅' : '❌'}</span>
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
