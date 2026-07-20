import React, { useState, useEffect } from 'react';
import SearchFilterPanel from './components/SearchFilterPanel';
import PgCard from './components/PgCard';
import PgDetail from './components/PgDetail';
import MapView from './components/MapView';
import AdminPage from './components/AdminPage';
import OwnerPage from './components/OwnerPage';
import 'leaflet/dist/leaflet.css';

import {
  auth,
  googleProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from './firebase';

// ─── Admin emails whitelist ────────────────────────────────────────────────
const ADMIN_EMAILS = ['admin@pgfind.com'];
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

function App() {
  // Lists
  const [pgList, setPgList]   = useState([]);
  const [cities, setCities]   = useState(['Hyderabad', 'Bangalore']);
  const [areas,  setAreas]    = useState([]);

  // Selections
  const [selectedCity,      setSelectedCity]      = useState('');
  const [selectedArea,      setSelectedArea]      = useState('');
  const [selectedType,      setSelectedType]      = useState('');
  const [maxPrice,          setMaxPrice]          = useState(25000);
  const [selectedAmenities, setSelectedAmenities] = useState([]);

  // UI States
  const [loading,         setLoading]         = useState(true);
  const [error,           setError]           = useState(null);
  const [selectedPg,      setSelectedPg]      = useState(null);
  const [mapPg,           setMapPg]           = useState(null);

  // Geolocation / Nearby
  const [nearbyMode,      setNearbyMode]      = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError,   setLocationError]   = useState(null);

  const getInitialViewMode = () => {
    const path = window.location.pathname.toLowerCase();
    if (path === '/admin') return 'admin';
    if (path === '/owner') return 'owner';
    return 'explore';
  };
  const [viewMode, setViewMode] = useState(getInitialViewMode());

  const navigateTo = (mode) => {
    setViewMode(mode);
    const path = mode === 'explore' ? '/' : '/' + mode;
    window.history.pushState({}, '', path);
  };

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.toLowerCase();
      if (path === '/admin') {
        setViewMode('admin');
      } else if (path === '/owner') {
        setViewMode('owner');
      } else {
        setViewMode('explore');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const [toast,      setToast]      = useState(null);
  const [syncing,    setSyncing]    = useState(false);

  // Auth States
  const [currentUser, setCurrentUser]   = useState(null);
  const [userRole,    setUserRole]      = useState(null); // 'user' | 'admin' | null
  const [showAuth,    setShowAuth]      = useState(false);
  const [authLoading, setAuthLoading]   = useState(false);
  const [authError,   setAuthError]     = useState('');

  // ── Auth observer ────────────────────────────────────────────────────────
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (user) {
        const role = ADMIN_EMAILS.includes(user.email) ? 'admin' : 'user';
        setUserRole(role);
        setShowAuth(false);
      } else {
        setUserRole(null);
      }
    });
    return unsub;
  }, []);

  // ── Toast ────────────────────────────────────────────────────────────────
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // ── Fetch cities ─────────────────────────────────────────────────────────
  const fetchCities = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/pgs/cities`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.length > 0) setCities(data);
      }
    } catch (err) {
      console.warn('Could not load cities from server, using default list', err);
    }
  };

  // ── Fetch areas ──────────────────────────────────────────────────────────
  const fetchAreas = async (city) => {
    try {
      const url = city
        ? `${API_BASE_URL}/api/pgs/areas?city=${encodeURIComponent(city)}`
        : `${API_BASE_URL}/api/pgs/areas`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setAreas(data);
      }
    } catch (err) {
      console.warn('Could not load areas from server', err);
      setAreas([]);
    }
  };

  // ── Fetch PGs with filters ───────────────────────────────────────────────
  const fetchFilteredPgs = async () => {
    setLoading(true);
    setNearbyMode(false);
    setLocationError(null);
    try {
      const queryParams = new URLSearchParams();
      if (selectedCity) queryParams.append('city', selectedCity);
      if (selectedArea) queryParams.append('area', selectedArea);
      if (selectedType) queryParams.append('type', selectedType);
      if (maxPrice < 25000) queryParams.append('maxPrice', maxPrice.toString());
      if (selectedAmenities.length > 0) {
        selectedAmenities.forEach(a => queryParams.append('amenities', a));
      }
      const res = await fetch(`${API_BASE_URL}/api/pgs?${queryParams.toString()}`);
      if (!res.ok) throw new Error('Failed to retrieve listings');
      setPgList(await res.json());
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Unable to connect to the backend server. Make sure the Spring Boot service is running.');
    } finally {
      setLoading(false);
    }
  };

  // ── Fetch nearby PGs using browser geolocation ───────────────────────────
  const fetchNearbyPgs = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }
    setLocationLoading(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const res = await fetch(
            `${API_BASE_URL}/api/pgs/nearby?lat=${latitude}&lon=${longitude}`
          );
          if (!res.ok) throw new Error('Nearby search failed');
          const data = await res.json();
          setPgList(data);
          setNearbyMode(true);
          setError(null);
          showToast(`Found ${data.length} PG${data.length !== 1 ? 's' : ''} near your location!`, 'success');
        } catch (err) {
          console.error(err);
          setLocationError('Could not fetch nearby PGs. Please try again.');
        } finally {
          setLocationLoading(false);
        }
      },
      (err) => {
        setLocationLoading(false);
        if (err.code === 1) {
          setLocationError('Location access denied. Please allow location permission and try again.');
        } else {
          setLocationError('Unable to retrieve your location. Please try again.');
        }
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  useEffect(() => { fetchCities(); }, []);
  useEffect(() => { fetchAreas(selectedCity); setSelectedArea(''); }, [selectedCity]);
  useEffect(() => {
    if (viewMode === 'explore') fetchFilteredPgs();
  }, [selectedCity, selectedArea, selectedType, maxPrice, selectedAmenities, viewMode]);

  // ── Amenity toggle ───────────────────────────────────────────────────────
  const handleAmenityToggle = (amenity) => {
    setSelectedAmenities(prev =>
      prev.includes(amenity) ? prev.filter(i => i !== amenity) : [...prev, amenity]
    );
  };

  const handleClearFilters = (type) => {
    if (type === 'amenities') setSelectedAmenities([]);
    else if (type === 'all') {
      setSelectedType(''); setMaxPrice(25000); setSelectedAmenities([]); setSelectedArea('');
    }
  };



  // ── View Details / Directions (requires login) ───────────────────────────
  const handleViewDetails = (pg) => {
    if (!currentUser) { setShowAuth(true); setAuthTab('user'); return; }
    setSelectedPg(pg);
  };

  const handleGetDirections = (pg) => {
    if (!currentUser) { setShowAuth(true); setAuthTab('user'); return; }
    setMapPg(pg);
  };

  // ── Firebase Auth handlers ───────────────────────────────────────────────
  const handleGoogleSignIn = async () => {
    setAuthLoading(true); setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in successfully!', 'success');
    } catch (err) {
      setAuthError(err.message || 'Google sign-in failed.');
    } finally {
      setAuthLoading(false);
    }
  };


  const handleSignOut = async () => {
    await signOut(auth);
    navigateTo('explore');
    showToast('Signed out successfully.', 'success');
  };

  // ── Avatar initials ──────────────────────────────────────────────────────
  const getInitials = (user) => {
    if (!user) return '';
    if (user.displayName) return user.displayName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
    return user.email?.[0]?.toUpperCase() || 'U';
  };

  // ── JSX ─────────────────────────────────────────────────────────────────
  // If admin page requested, render it standalone
  if (viewMode === 'admin') {
    return <AdminPage onBack={() => navigateTo('explore')} />;
  }

  // If owner page requested, render it standalone
  if (viewMode === 'owner') {
    return <OwnerPage onBack={() => navigateTo('explore')} />;
  }

  return (
    <div className="app-container">

      {/* Navbar */}
      <header className="navbar">
        <div className="logo" onClick={() => { navigateTo('explore'); setSelectedArea(''); }}>
          <div className="logo-icon">PG</div>
          <span>PG Find</span>
        </div>

        <div className="nav-links">

          {currentUser ? (
            <div className="auth-user-pill">
              <div className="user-avatar" title={currentUser.displayName || currentUser.email}>
                {currentUser.photoURL
                  ? <img src={currentUser.photoURL} alt="avatar" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                  : getInitials(currentUser)
                }
              </div>
              <span className="user-name">{currentUser.displayName || currentUser.email?.split('@')[0]}</span>
              {userRole === 'admin' && <span className="role-badge">Admin</span>}
              <button className="btn btn-ghost-sm" onClick={handleSignOut}>Sign Out</button>
            </div>
          ) : (
            <button type="button" className="btn btn-outline" onClick={() => { setShowAuth(true); setAuthTab('user'); }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content">
        {viewMode === 'explore' && (
          <>
            {/* Hero Section */}
            <section className="hero">
              <h1>Find Your Perfect Home Away From Home</h1>
              <p>Discover verified Paying Guest accommodations in Hyderabad and Bangalore with modern amenities, flexible sharing options, and instant host connectivity.</p>

              <div className="search-container">
                <div className="search-field">
                  <label htmlFor="search-city-select">Select City</label>
                  <select id="search-city-select" value={selectedCity} onChange={(e) => setSelectedCity(e.target.value)}>
                    <option value="">All Cities</option>
                    {cities.map(city => <option key={city} value={city}>{city}</option>)}
                  </select>
                </div>

                <div className="search-field">
                  <label htmlFor="search-area-select">Select Locality / Area</label>
                  <select id="search-area-select" value={selectedArea} onChange={(e) => setSelectedArea(e.target.value)}>
                    <option value="">All Localities / Nearby</option>
                    {areas.map(area => <option key={area} value={area}>{area}</option>)}
                  </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', padding: '0 0.5rem', gap: '0.5rem' }}>
                  <button type="button" className="btn btn-primary" style={{ height: '48px', padding: '0 1.5rem' }} onClick={fetchFilteredPgs}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <circle cx="11" cy="11" r="8"></circle>
                      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    </svg>
                    Search
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ height: '48px', padding: '0 1.25rem', display: 'flex', alignItems: 'center', gap: '0.4rem', whiteSpace: 'nowrap' }}
                    onClick={fetchNearbyPgs}
                    disabled={locationLoading}
                    title="Find PG accommodations near your current location"
                  >
                    {locationLoading ? (
                      <><div className="map-radar-ring" style={{ width: '16px', height: '16px', position: 'static' }}></div> Locating...</>
                    ) : (
                      <>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <circle cx="12" cy="12" r="3"/>
                          <path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>
                        </svg>
                        Near Me
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Location error */}
              {locationError && (
                <div style={{ marginTop: '1rem', padding: '0.75rem 1rem', background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.4)', borderRadius: '10px', color: '#fca5a5', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                  {locationError}
                </div>
              )}
            </section>

            {/* Split Screen */}
            <div className="explore-section">
              <SearchFilterPanel
                selectedType={selectedType}
                onTypeChange={setSelectedType}
                maxPrice={maxPrice}
                onPriceChange={setMaxPrice}
                selectedAmenities={selectedAmenities}
                onAmenityToggle={handleAmenityToggle}
                onClearFilters={handleClearFilters}
              />

              <div className="listings-container">
                <div className="listings-header">
                  <div>
                    <h2>
                      {nearbyMode
                        ? '📍 PGs Near Your Location'
                        : selectedArea
                        ? `${selectedArea}${selectedCity ? `, ${selectedCity}` : ''}`
                        : `Accommodations in ${selectedCity || 'All Cities'}`}
                    </h2>
                    <span className="listings-count">
                      {loading || locationLoading ? 'Searching...' : `${pgList.length} properties found`}
                    </span>
                    {nearbyMode && (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ marginTop: '0.5rem', padding: '0.3rem 0.8rem', fontSize: '0.8rem' }}
                        onClick={() => { setNearbyMode(false); fetchFilteredPgs(); }}
                      >
                        ✕ Clear Near Me
                      </button>
                    )}
                  </div>
                </div>

                {error && (
                  <div className="empty-state" style={{ borderColor: 'var(--danger)', background: 'rgba(239,68,68,0.05)' }}>
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--danger)' }}>
                      <polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/>
                      <line x1="12" y1="8" x2="12" y2="12"/>
                      <line x1="12" y1="16" x2="12.01" y2="16"/>
                    </svg>
                    <h3 style={{ color: 'white', marginTop: '1rem' }}>Backend Connection Error</h3>
                    <p style={{ marginTop: '0.5rem', maxWidth: '500px', margin: '0.5rem auto 0' }}>{error}</p>
                    <button type="button" className="btn btn-secondary" style={{ marginTop: '1.25rem' }} onClick={fetchFilteredPgs}>
                      Retry Connection
                    </button>
                  </div>
                )}

                {!error && loading && (
                  <div className="empty-state">
                    <div className="map-radar-ring" style={{ position: 'static', margin: '0 auto 1rem', width: '40px', height: '40px' }}></div>
                    <p>Loading premium PG stays in {selectedCity || 'all cities'}...</p>
                  </div>
                )}

                {!error && !loading && pgList.length === 0 && (
                  <div className="empty-state">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                      <polyline points="9 22 9 12 15 12 15 22"/>
                    </svg>
                    <h3>No Accommodations Found</h3>
                    <p style={{ marginTop: '0.5rem' }}>
                      Try selecting another city or area to find PG listings.
                    </p>
                    <button type="button" className="btn btn-secondary" style={{ marginTop: '1.25rem' }} onClick={() => handleClearFilters('all')}>
                      Reset Filters
                    </button>
                  </div>
                )}

                {!error && !loading && pgList.length > 0 && (
                  <div className="listings-grid">
                    {pgList.map(pg => (
                      <PgCard
                        key={pg.id}
                        pg={pg}
                        onViewDetails={() => handleViewDetails(pg)}
                        onGetDirections={() => handleGetDirections(pg)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>

      {/* Detail View Modal */}
      {selectedPg && (
        <PgDetail
          pg={selectedPg}
          onClose={() => setSelectedPg(null)}
          onGetDirections={() => { setSelectedPg(null); setMapPg(selectedPg); }}
        />
      )}

      {/* Map Directions Modal */}
      {mapPg && <MapView pg={mapPg} onClose={() => setMapPg(null)} />}

      {/* ── Auth Modal ───────────────────────────────────────────────────── */}
      {showAuth && (
        <div className="modal-overlay" onClick={() => setShowAuth(false)}>
          <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowAuth(false)}>✕</button>

            <div className="auth-modal-header">
              <div className="logo-icon" style={{ width: '44px', height: '44px', fontSize: '1rem', margin: '0 auto 1rem' }}>PG</div>
              <h2>Welcome to PG Find</h2>
              <p>Sign in to unlock all features</p>
            </div>

            <div className="auth-modal-body">
              <div className="auth-panel">
                <p className="auth-panel-desc">Sign in with your Google account to browse, view details and get directions.</p>
                <button
                  className="btn-google-signin"
                  onClick={handleGoogleSignIn}
                  disabled={authLoading}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  {authLoading ? 'Signing in...' : 'Continue with Google'}
                </button>
                {authError && <div className="auth-error">{authError}</div>}
              </div>
            </div>

            <div className="auth-modal-footer">
              <p>By signing in, you agree to our <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy</a>.</p>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type === 'success' ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ color: 'var(--success)' }}>
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ color: 'var(--danger)' }}>
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Footer */}
      <footer className="footer">
        <p>&copy; 2026 PG Find Premium Accommodations. All rights reserved.</p>
        <p style={{ fontSize: '0.75rem', marginTop: '0.25rem', opacity: 0.7 }}>Hyderabad &bull; Bangalore Coliving Network</p>
      </footer>
    </div>
  );
}

export default App;
