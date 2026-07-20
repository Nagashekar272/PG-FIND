import React, { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet default marker icon broken in Vite/webpack
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom PG marker (indigo pin)
const pgIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-violet.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// Custom user location marker (green pin)
const userIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// Helper: dynamically updates map center and zoom level when they resolve asynchronously or change during navigation
function ChangeView({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, zoom || 14);
    }
  }, [center, zoom, map]);
  return null;
}

// Helper: auto-fit map bounds to show both markers (only used in preview mode)
function FitBounds({ positions }) {
  const map = useMap();
  useEffect(() => {
    if (positions && positions.length >= 2) {
      const bounds = L.latLngBounds(positions);
      map.fitBounds(bounds, { padding: [60, 60] });
    }
  }, [positions, map]);
  return null;
}

// Helper: Click map to place starting location
function MapClickHandler({ setUserCoords, setStatus, isNavigating }) {
  useMapEvents({
    click(e) {
      if (!isNavigating) {
        setUserCoords([e.latlng.lat, e.latlng.lng]);
        setStatus('Recalculating route...');
      }
    },
  });
  return null;
}

// Helper: Calculate bearing angle (degrees) between two lat/lon coordinates
function calculateAngle(p1, p2) {
  if (!p1 || !p2) return 0;
  const [lat1, lon1] = p1;
  const [lat2, lon2] = p2;
  
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const lat1Rad = lat1 * Math.PI / 180;
  const lat2Rad = lat2 * Math.PI / 180;
  
  const y = Math.sin(dLon) * Math.cos(lat2Rad);
  const x = Math.cos(lat1Rad) * Math.sin(lat2Rad) - Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLon);
  let bearing = Math.atan2(y, x) * 180 / Math.PI;
  return (bearing + 360) % 360;
}

// Helper: Custom Rotating User Navigation Icon
const createNavIcon = (angle) => {
  return new L.divIcon({
    className: 'nav-user-marker-container',
    html: `
      <div class="nav-user-marker" style="transform: rotate(${angle}deg);">
        <svg viewBox="0 0 24 24" width="36" height="36" fill="#3b82f6" stroke="#ffffff" stroke-width="2.5" style="filter: drop-shadow(0px 3px 6px rgba(59,130,246,0.4));">
          <path d="M12 2L2 22l10-6 10 6L12 2z" />
        </svg>
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18]
  });
};

// Helper: Synthesize beautiful navigation instruction sentence
const getStepInstruction = (step, destinationName) => {
  const type = step.maneuver?.type;
  const modifier = step.maneuver?.modifier;
  const roadName = step.name || 'local street';
  
  if (type === 'depart') {
    return `Head toward ${roadName}`;
  }
  if (type === 'arrive') {
    return `Arrive at ${destinationName}`;
  }
  
  const direction = modifier ? modifier.replace('-', ' ') : '';
  
  if (type === 'turn') {
    return `Turn ${direction} onto ${roadName}`;
  }
  if (type === 'new name') {
    return `Continue onto ${roadName}`;
  }
  if (type === 'ramp') {
    return `Take the ramp ${direction} onto ${roadName}`;
  }
  if (type === 'merge') {
    return `Merge ${direction} onto ${roadName}`;
  }
  
  if (direction) {
    return `Go ${direction} on ${roadName}`;
  }
  
  return `Continue on ${roadName}`;
};

// Helper: Get step arrow SVG based on maneuver modifier
const getManeuverIcon = (modifier, type) => {
  if (type === 'arrive') {
    return (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
        <circle cx="12" cy="10" r="3" />
      </svg>
    );
  }
  
  if (modifier?.includes('left')) {
    return (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2.5">
        <path d="M19 12H5M12 19l-7-7 7-7" />
      </svg>
    );
  }
  
  if (modifier?.includes('right')) {
    return (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2.5">
        <path d="M5 12h14M12 5l7 7-7 7" />
      </svg>
    );
  }
  
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="2.5">
      <line x1="12" y1="19" x2="12" y2="5" />
      <polyline points="5 12 12 5 19 12" />
    </svg>
  );
};

function MapView({ pg, onClose }) {
  const [pgCoords, setPgCoords]       = useState(null);
  const [userCoords, setUserCoords]   = useState(null);
  const [routePoints, setRoutePoints] = useState([]);
  const [routeInfo, setRouteInfo]     = useState(null);
  const [status, setStatus]           = useState('Locating PG on map...');
  const [error, setError]             = useState(null);

  // Navigation simulation states
  const [steps, setSteps]                     = useState([]);
  const [isNavigating, setIsNavigating]       = useState(false);
  const [navigationIndex, setNavigationIndex] = useState(0);
  const [navSpeed, setNavSpeed]               = useState(2); // Points jumped per interval tick
  const [arrived, setArrived]                 = useState(false);
  const [isSimulating, setIsSimulating]       = useState(false); // Default to FALSE: real GPS tracking
  
  const lastAngleRef = useRef(0);
  const watchIdRef = useRef(null);

  // ── Step 1: Geocode PG address via Nominatim ──────────────────────────────
  useEffect(() => {
    const geocode = async () => {
      try {
        const query = encodeURIComponent(`${pg.name}, ${pg.address}`);
        const url   = `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1`;
        const res   = await fetch(url, {
          headers: { 'User-Agent': 'PGFind/1.0 (pg-find-app@example.com)' }
        });
        const data  = await res.json();

        if (data && data.length > 0) {
          const lat = parseFloat(data[0].lat);
          const lon = parseFloat(data[0].lon);
          setPgCoords([lat, lon]);
          setStatus('PG found! Requesting your location...');
        } else {
          // Use hardcoded area coordinates as fallback
          const fallback = getAreaCoords(pg.area, pg.city);
          setPgCoords(fallback);
          setStatus('PG found (approx)! Requesting your location...');
        }
      } catch (err) {
        const fallback = getAreaCoords(pg.area, pg.city);
        setPgCoords(fallback);
        setStatus('Using approximate location.');
      }
    };
    geocode();
  }, [pg]);

  // ── Step 2: Get user GPS location ────────────────────────────────────────
  useEffect(() => {
    if (!pgCoords) return;
    if (!navigator.geolocation) {
      // Fallback if geolocation is not supported
      const fallback = getAreaCoords(pg.area, pg.city);
      setUserCoords([fallback[0] - 0.01, fallback[1] - 0.01]);
      setStatus('Location access not available. Adjust by clicking map or dragging pin.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = [pos.coords.latitude, pos.coords.longitude];
        setUserCoords(coords);
        setStatus('Calculating route...');
      },
      () => {
        // Fallback if access denied or times out
        const fallback = getAreaCoords(pg.area, pg.city);
        setUserCoords([fallback[0] - 0.01, fallback[1] - 0.01]);
        setStatus('Location access denied/failed. Adjust by clicking map or dragging pin.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, [pgCoords, pg.area, pg.city]);

  // ── Step 3: Fetch route from OSRM with steps = true ──────────────────────
  useEffect(() => {
    if (!pgCoords || !userCoords) return;
    const fetchRoute = async () => {
      try {
        const [uLat, uLon] = userCoords;
        const [pLat, pLon] = pgCoords;
        const url = `https://router.project-osrm.org/route/v1/driving/${uLon},${uLat};${pLon},${pLat}?overview=full&geometries=geojson&steps=true`;
        const res  = await fetch(url);
        const data = await res.json();

        if (data.routes && data.routes.length > 0) {
          const route    = data.routes[0];
          const coords   = route.geometry.coordinates.map(([lon, lat]) => [lat, lon]);
          const distKm   = (route.distance / 1000).toFixed(1);
          const durMins  = Math.round(route.duration / 60);
          
          setRoutePoints(coords);
          setRouteInfo({
            distance: distKm,
            duration: durMins,
            totalDistance: route.distance, // in meters
            totalDuration: route.duration  // in seconds
          });
          
          // Map OSRM steps to indices in coords
          if (route.legs && route.legs[0] && route.legs[0].steps) {
            const rawSteps = route.legs[0].steps;
            const mapped = rawSteps.map((step) => {
              const [stepLon, stepLat] = step.maneuver.location;
              // Find closest coordinate index in coords
              let minIndex = 0;
              let minDistance = Infinity;
              coords.forEach((c, idx) => {
                const d = Math.pow(c[0] - stepLat, 2) + Math.pow(c[1] - stepLon, 2);
                if (d < minDistance) {
                  minDistance = d;
                  minIndex = idx;
                }
              });
              return {
                ...step,
                pointIndex: minIndex,
                instruction: getStepInstruction(step, pg.name)
              };
            });
            setSteps(mapped);
          } else {
            setSteps([]);
          }
          
          setStatus('Route ready!');
        }
      } catch (err) {
        setStatus('Map ready. (Route calculation failed)');
      }
    };
    fetchRoute();
  }, [pgCoords, userCoords, pg.name]);

  // Snapping algorithm: Find index of the point on the route closest to the current user coordinates
  const findClosestRouteIndex = (coords, points) => {
    if (!coords || !points || points.length === 0) return 0;
    let minIndex = 0;
    let minDistance = Infinity;
    points.forEach((p, idx) => {
      const d = Math.pow(p[0] - coords[0], 2) + Math.pow(p[1] - coords[1], 2);
      if (d < minDistance) {
        minDistance = d;
        minIndex = idx;
      }
    });
    return minIndex;
  };

  // ── Step 4: Real-time GPS Position Tracking & Route Snapping ─────────────
  useEffect(() => {
    if (isNavigating && !arrived && !isSimulating) {
      if (navigator.geolocation) {
        watchIdRef.current = navigator.geolocation.watchPosition(
          (pos) => {
            const gpsCoords = [pos.coords.latitude, pos.coords.longitude];
            // Snap GPS position to closest point on the route
            if (routePoints.length > 0) {
              const closestIdx = findClosestRouteIndex(gpsCoords, routePoints);
              setNavigationIndex(closestIdx);
              
              if (closestIdx >= routePoints.length - 1) {
                setArrived(true);
              }
            }
          },
          (err) => {
            console.warn('GPS Watch error:', err);
          },
          {
            enableHighAccuracy: true,
            maximumAge: 1000,
            timeout: 10000
          }
        );
      }
    }
    
    return () => {
      if (watchIdRef.current) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [isNavigating, routePoints, arrived, isSimulating]);

  // ── Step 5: Animation simulation loop (Demo mode) ────────────────────────
  useEffect(() => {
    let intervalId = null;
    if (isNavigating && routePoints.length > 0 && !arrived && isSimulating) {
      intervalId = setInterval(() => {
        setNavigationIndex((prevIdx) => {
          const nextIdx = prevIdx + navSpeed;
          if (nextIdx >= routePoints.length - 1) {
            clearInterval(intervalId);
            setArrived(true);
            return routePoints.length - 1;
          }
          return nextIdx;
        });
      }, 250);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isNavigating, routePoints, navSpeed, arrived, isSimulating]);

  const handleStartNavigation = () => {
    if (routePoints.length === 0) return;
    setNavigationIndex(0);
    setArrived(false);
    setIsSimulating(false); // Default to live GPS mode on start
    setIsNavigating(true);
  };

  const handleEndNavigation = () => {
    setIsNavigating(false);
    setIsSimulating(false);
    setNavigationIndex(0);
    setArrived(false);
    if (watchIdRef.current) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  };

  // Find current step index based on navigationIndex
  let currentStepIdx = 0;
  if (steps.length > 0) {
    for (let i = 0; i < steps.length; i++) {
      if (navigationIndex >= steps[i].pointIndex) {
        currentStepIdx = i;
      } else {
        break;
      }
    }
  }
  const currentStep = steps[currentStepIdx];

  // Calculate distance to next maneuver step
  const getDistanceToNextManeuver = () => {
    if (!currentStep || currentStepIdx === steps.length - 1) return null;
    const nextStep = steps[currentStepIdx + 1];
    if (!nextStep) return null;
    
    const stepStart = currentStep.pointIndex;
    const stepEnd = nextStep.pointIndex;
    const totalPoints = stepEnd - stepStart;
    
    if (totalPoints <= 0) return null;
    
    const completedPoints = navigationIndex - stepStart;
    const fraction = Math.min(Math.max(completedPoints / totalPoints, 0), 1);
    const distMeters = currentStep.distance * (1 - fraction);
    
    if (distMeters >= 1000) {
      return `${(distMeters / 1000).toFixed(1)} km`;
    }
    return `${Math.round(distMeters)} m`;
  };

  // Get remaining stats for bottom panel
  const getRemainingStats = () => {
    if (!routeInfo) return { distance: '0.0 km', duration: '0 min', eta: '' };
    
    const totalPoints = routePoints.length;
    if (totalPoints <= 1) return { distance: '0.0 km', duration: '0 min', eta: '' };
    
    const fraction = 1 - (navigationIndex / (totalPoints - 1));
    const remMeters = routeInfo.totalDistance * fraction;
    const remSeconds = routeInfo.totalDuration * fraction;
    
    const distStr = remMeters >= 1000 
      ? `${(remMeters / 1000).toFixed(1)} km` 
      : `${Math.round(remMeters)} m`;
      
    const durMins = Math.round(remSeconds / 60);
    const durStr = durMins > 0 ? `${durMins} min` : 'Under a minute';
    
    // Calculate ETA
    const etaDate = new Date();
    etaDate.setSeconds(etaDate.getSeconds() + remSeconds);
    const etaStr = etaDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    return {
      distance: distStr,
      duration: durStr,
      eta: etaStr,
      percent: Math.min(Math.round((navigationIndex / (totalPoints - 1)) * 100), 100)
    };
  };

  const getActiveUserAngle = () => {
    if (!routePoints || routePoints.length <= 1) return 0;
    const p1 = routePoints[navigationIndex];
    const p2 = routePoints[Math.min(navigationIndex + 1, routePoints.length - 1)];
    if (!p1 || !p2 || (p1[0] === p2[0] && p1[1] === p2[1])) {
      return lastAngleRef.current;
    }
    const angle = calculateAngle(p1, p2);
    lastAngleRef.current = angle;
    return angle;
  };

  const activeUserAngle = getActiveUserAngle();
  const remainingStats = getRemainingStats();
  const allPositions = [pgCoords, userCoords].filter(Boolean);
  const simulatedUserCoords = isNavigating ? routePoints[navigationIndex] : null;

  return (
    <div className="map-view-overlay" onClick={onClose}>
      <div className="map-view-modal" onClick={(e) => e.stopPropagation()}>

        {/* Dynamic Header: Navigation Guidance Banner OR Default Header */}
        {isNavigating ? (
          <div className="nav-top-banner">
            <div className="nav-maneuver-icon">
              {getManeuverIcon(currentStep?.maneuver?.modifier, currentStep?.maneuver?.type)}
            </div>
            <div className="nav-instruction-details">
              {getDistanceToNextManeuver() && (
                <div className="nav-next-dist">In {getDistanceToNextManeuver()}</div>
              )}
              <div className="nav-instruction-text">
                {currentStep ? currentStep.instruction : 'Follow the route'}
              </div>
              {steps[currentStepIdx + 1] && (
                <div className="nav-next-step-preview">
                  Then: {steps[currentStepIdx + 1].instruction}
                </div>
              )}
            </div>
            <div className="nav-controls-top">
              <button className="btn-exit-nav" onClick={handleEndNavigation}>
                Exit
              </button>
            </div>
          </div>
        ) : (
          <div className="map-view-header">
            <div className="map-view-header-info">
              <div className="map-view-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polygon points="3 11 22 2 13 21 11 13 3 11"/>
                </svg>
              </div>
              <div>
                <h3 className="map-view-title">Directions to {pg.name}</h3>
                <p className="map-view-subtitle">{pg.address}</p>
              </div>
            </div>
            <button className="map-view-close" onClick={onClose} aria-label="Close map">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
        )}

        {/* Route Info Bar (only shown when not actively navigating) */}
        {!isNavigating && (
          routeInfo ? (
            <div className="map-route-bar">
              <div className="map-route-stat">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                </svg>
                <span>{routeInfo.duration} mins drive</span>
              </div>
              <div className="map-route-divider"/>
              <div className="map-route-stat">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="2" x2="12" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                </svg>
                <span>{routeInfo.distance} km away</span>
              </div>
              <div className="map-route-divider"/>
              <div className="map-route-legend">
                <span className="legend-dot user-dot"/>
                <span>You</span>
                <span className="legend-dot pg-dot"/>
                <span>{pg.name}</span>
              </div>
            </div>
          ) : (
            <div className="map-status-bar">
              <div className="map-status-spinner"/>
              <span>{status}</span>
            </div>
          )
        )}

        {/* Map Container */}
        <div className="map-view-container">
          {pgCoords ? (
            <MapContainer
              center={isNavigating ? (simulatedUserCoords || userCoords) : pgCoords}
              zoom={isNavigating ? 17 : 14}
              style={{ height: '420px', width: '100%', zIndex: 1 }}
              zoomControl={true}
            >
              <ChangeView 
                center={isNavigating ? (simulatedUserCoords || userCoords) : pgCoords} 
                zoom={isNavigating ? 17 : 14} 
              />
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />

              {/* Completed Route line (Gray dashed) */}
              {isNavigating && navigationIndex > 0 && (
                <Polyline
                  positions={routePoints.slice(0, navigationIndex + 1)}
                  pathOptions={{ color: '#64748b', weight: 6, opacity: 0.6, dashArray: '5, 8' }}
                />
              )}

              {/* Remaining Route line (Indigo solid) */}
              {routePoints.length > 0 && (
                <Polyline
                  positions={isNavigating ? routePoints.slice(navigationIndex) : routePoints}
                  pathOptions={{ color: '#4f46e5', weight: 6, opacity: 0.9 }}
                />
              )}

              {/* PG Marker */}
              <Marker position={pgCoords} icon={pgIcon}>
                <Popup>
                  <strong>{pg.name}</strong><br/>
                  {pg.address}<br/>
                  <span style={{ color: '#6366f1', fontWeight: 600 }}>
                    ₹{pg.startingPrice?.toLocaleString('en-IN')}/mo
                  </span>
                </Popup>
              </Marker>

              {/* Static User Marker (non-navigating) - draggable to correct inaccurate GPS */}
              {userCoords && !isNavigating && (
                <Marker 
                  position={userCoords} 
                  icon={userIcon}
                  draggable={true}
                  eventHandlers={{
                    dragend: (e) => {
                      const marker = e.target;
                      const position = marker.getLatLng();
                      setUserCoords([position.lat, position.lng]);
                      setStatus('Recalculating route...');
                    }
                  }}
                >
                  <Popup>
                    <strong>📍 Your Location</strong><br/>
                    <span style={{ fontSize: '0.8rem', color: '#4f46e5', fontWeight: '500' }}>
                      Drag this pin or click anywhere on the map to adjust starting location.
                    </span>
                  </Popup>
                </Marker>
              )}

              {/* Rotating User Marker (navigating) */}
              {isNavigating && simulatedUserCoords && (
                <Marker position={simulatedUserCoords} icon={createNavIcon(activeUserAngle)}>
                  <Popup><strong>📍 Navigating...</strong></Popup>
                </Marker>
              )}

              {/* Map click listener to set start location */}
              <MapClickHandler setUserCoords={setUserCoords} setStatus={setStatus} isNavigating={isNavigating} />

              {/* Auto-fit map to show both markers (only when not navigating) */}
              {allPositions.length >= 2 && !isNavigating && <FitBounds positions={allPositions} />}
            </MapContainer>
          ) : (
            <div className="map-loading">
              <div className="map-radar-ring" style={{ position: 'static', width: '50px', height: '50px' }}/>
              <p>Loading map...</p>
            </div>
          )}

          {/* Arrival Completion Dialog Card Overlay */}
          {arrived && (
            <div className="nav-arrival-card">
              <div className="arrival-icon-wrapper">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="3" className="arrival-checkmark">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h4>Arrived at PG!</h4>
              <p>You have reached <strong>{pg.name}</strong>.</p>
              <button className="btn-arrival-done" onClick={handleEndNavigation}>
                Done
              </button>
            </div>
          )}
        </div>

        {/* Dynamic Footer: Bottom Navigation Panel OR Standard Footer */}
        {isNavigating ? (
          <div className="nav-bottom-panel">
            <div className="nav-progress-bar-container">
              <div className="nav-progress-bar-fill" style={{ width: `${remainingStats.percent}%` }} />
            </div>
            
            <div className="nav-bottom-content">
              <div className="nav-stats-left">
                <div className="nav-stat-group time">
                  <span className="nav-stat-val">{remainingStats.duration}</span>
                  <span className="nav-stat-lbl">min</span>
                </div>
                <div className="nav-stats-divider" />
                <div className="nav-stat-group distance">
                  <span className="nav-stat-val">{remainingStats.distance}</span>
                  <span className="nav-stat-lbl">left</span>
                </div>
                <div className="nav-stats-divider" />
                <div className="nav-stat-group eta">
                  <span className="nav-stat-val">{remainingStats.eta}</span>
                  <span className="nav-stat-lbl">ETA</span>
                </div>
              </div>

              <div className="nav-controls-right">
                {/* Mode selector (GPS vs simulation) */}
                <div className="nav-speed-pills">
                  <button 
                    type="button"
                    className={`speed-pill ${!isSimulating ? 'active' : ''}`}
                    onClick={() => setIsSimulating(false)}
                    title="Real-time GPS Tracking"
                  >
                    📡 Live GPS
                  </button>
                  <button 
                    type="button"
                    className={`speed-pill ${isSimulating ? 'active' : ''}`}
                    onClick={() => setIsSimulating(true)}
                    title="Simulation Demo"
                  >
                    ▶️ Simulate
                  </button>
                </div>

                {/* Speed Multiplier Pill Selector (only visible during simulation) */}
                {isSimulating && (
                  <div className="nav-speed-pills">
                    <button 
                      type="button"
                      className={`speed-pill ${navSpeed === 1 ? 'active' : ''}`}
                      onClick={() => setNavSpeed(1)}
                      title="Simulation Speed 1x"
                    >
                      1x
                    </button>
                    <button 
                      type="button"
                      className={`speed-pill ${navSpeed === 2 ? 'active' : ''}`}
                      onClick={() => setNavSpeed(2)}
                      title="Simulation Speed 2x"
                    >
                      2x
                    </button>
                    <button 
                      type="button"
                      className={`speed-pill ${navSpeed === 5 ? 'active' : ''}`}
                      onClick={() => setNavSpeed(5)}
                      title="Simulation Speed 5x"
                    >
                      5x
                    </button>
                  </div>
                )}
                
                <button type="button" className="btn-end-nav" onClick={handleEndNavigation}>
                  End Route
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="map-view-footer">
            <span className="map-powered-by">
              Map data © <a href="https://www.openstreetmap.org" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(pg.name + ', ' + pg.address)}`}
                target="_blank"
                rel="noreferrer"
                className="map-open-gmaps"
              >
                Open in Google Maps ↗
              </a>
              {routePoints.length > 0 && (
                <button type="button" className="btn btn-primary btn-sm" onClick={handleStartNavigation} style={{ gap: '0.4rem' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polygon points="3 11 22 2 13 21 11 13 3 11"/>
                  </svg>
                  Start Navigation
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Fallback coordinates for known areas
function getAreaCoords(area, city) {
  const map = {
    'Madhapur':     [17.4435, 78.3772], 'Gachibowli':  [17.4401, 78.3489],
    'Hitech City':  [17.4486, 78.3908], 'Kondapur':    [17.4592, 78.3615],
    'Banjara Hills':[17.4126, 78.4483], 'Jubilee Hills':[17.4313, 78.4081],
    'Kukatpally':   [17.4948, 78.3996], 'Ameerpet':    [17.4374, 78.4487],
    'KPHB':         [17.4972, 78.3941], 'Miyapur':     [17.5099, 78.3610],
    'Financial District':[17.4151,78.3436],'Manikonda':[17.4043,78.3832],
    'Koramangala':  [12.9352, 77.6245], 'Indiranagar': [12.9784, 77.6408],
    'HSR Layout':   [12.9116, 77.6389], 'Whitefield':  [12.9698, 77.7499],
    'BTM Layout':   [12.9166, 77.6101], 'Electronic City':[12.8458,77.6692],
    'Marathahalli': [12.9591, 77.6974], 'Jayanagar':   [12.9254, 77.5938],
    'Bellandur':    [12.9288, 77.6736], 'Sarjapur Road':[12.9121,77.6894],
    'Hebbal':       [13.0358, 77.5970], 'JP Nagar':    [12.9007, 77.5942],
  };
  if (map[area]) return map[area];
  return city === 'Bangalore' ? [12.9716, 77.5946] : [17.3850, 78.4867];
}

export default MapView;
