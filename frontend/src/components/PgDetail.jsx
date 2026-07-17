import React, { useEffect } from 'react';

function PgDetail({ pg, onClose, onGetDirections }) {
  // Prevent background scrolling when modal is open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  if (!pg) return null;

  const {
    name,
    city,
    area,
    address,
    pgType,
    sharingOptions = [],
    startingPrice,
    amenities = [],
    contactNumber,
    contactEmail,
    rating = 4.0,
    imageUrl,
    description
  } = pg;

  const typeClass = pgType ? pgType.toLowerCase() : 'coliving';
  const formattedPrice = startingPrice ? startingPrice.toLocaleString('en-IN') : 'N/A';

  // Calculate approximate sharing prices based on starting price
  const getSharingPrice = (option) => {
    if (option.toLowerCase().includes('single')) return startingPrice;
    if (option.toLowerCase().includes('double')) return Math.round(startingPrice * 0.75);
    if (option.toLowerCase().includes('triple')) return Math.round(startingPrice * 0.58);
    return Math.round(startingPrice * 0.45);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {/* Sticky Top Header Nav */}
        <div className="detail-top-nav">
          <button type="button" className="detail-back-btn" onClick={onClose} aria-label="Go back to listings">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            <span>Back to Listings</span>
          </button>
          
          <button type="button" className="detail-close-x" onClick={onClose} aria-label="Close details">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <div className="detail-hero">
          <img 
            src={imageUrl || 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80'} 
            alt={name} 
            className="detail-hero-image"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80';
            }}
          />
          <div className="detail-hero-overlay">
            <span className={`pg-card-badge ${typeClass}`} style={{ position: 'static', marginRight: '0.75rem' }}>
              {pgType}
            </span>
            <span className="pg-card-rating" style={{ position: 'static', display: 'inline-flex' }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
              </svg>
              {rating.toFixed(1)} / 5.0
            </span>
            <h2 className="detail-title">{name}</h2>
            <p style={{ color: 'var(--text-sub)', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
              {address}
            </p>
          </div>
        </div>

        <div className="detail-body">
          <div className="detail-grid">
            <div>
              <div className="detail-description">
                <h3>About this PG</h3>
                <p style={{ marginTop: '0.5rem', fontSize: '0.95rem' }}>
                  {description || "No description provided. Please call the owner for further details about house rules, kitchen facilities, deposits, and room sharing custom options."}
                </p>
              </div>

              <div className="detail-info-box">
                <h3>Amenities Provided</h3>
                <div className="detail-amenities-grid">
                  {amenities.length > 0 ? (
                    amenities.map((amenity, idx) => (
                      <div key={idx} className="detail-amenity-item">
                        <span className="detail-amenity-icon">✓</span>
                        <span>{amenity}</span>
                      </div>
                    ))
                  ) : (
                    <span style={{ color: 'var(--text-muted)' }}>Standard amenities included.</span>
                  )}
                </div>
              </div>

              <div className="detail-info-box">
                <h3>House Rules & Guidelines</h3>
                <ul style={{ color: 'var(--text-sub)', fontSize: '0.9rem', paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <li>Gate curfew: 10:30 PM (Exceptions with prior notice)</li>
                  <li>Guests allowed only in the common visitor area</li>
                  <li>No smoking/drinking allowed within the room premises</li>
                  <li>1-month advance security deposit required</li>
                  <li>15 days prior notification needed for moving out</li>
                </ul>
              </div>
            </div>

            <div>
              <div className="detail-sidebar-box">
                <div className="detail-price-tag">
                  ₹{formattedPrice}
                  <span>/month</span>
                </div>
                
                <h4 style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Sharing Rates
                </h4>
                <div className="detail-sharing-list">
                  {sharingOptions.map((option, idx) => (
                    <div key={idx} className="detail-sharing-item">
                      <span>{option} Room</span>
                      <span style={{ fontWeight: '700', color: 'white' }}>
                        ₹{getSharingPrice(option).toLocaleString('en-IN')}/mo
                      </span>
                    </div>
                  ))}
                </div>

                <div className="contact-card">
                  <h4 style={{ fontSize: '0.85rem', color: 'var(--primary)', marginBottom: '0.75rem', fontWeight: '700' }}>
                    Owner Contact Details
                  </h4>
                  <div className="contact-row">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--primary)' }}>
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                    </svg>
                    <span>Phone:</span> {contactNumber || "+91 9900990099"}
                  </div>
                  <div className="contact-row">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--primary)' }}>
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                      <polyline points="22,6 12,13 2,6"></polyline>
                    </svg>
                    <span>Email:</span> {contactEmail || "owner@pgfind.com"}
                  </div>
                </div>

                <h4 style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Nearby Area Details
                </h4>
                <div className="map-mockup">
                  <div className="map-radar-ring"></div>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--accent)' }}>
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                  <span style={{ fontWeight: '700', color: 'white' }}>{area} Radar</span>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', fontSize: '0.7rem' }}>
                    <span>🚇 Metro Station ~ 500m</span>
                    <span>🍔 Food Court ~ 200m</span>
                    <span>🏢 Tech Park ~ 1.2km</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    if (onGetDirections) onGetDirections();
                  }}
                  style={{ width: '100%', marginTop: '1rem', justifyContent: 'center' }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>
                  </svg>
                  Get Directions
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PgDetail;
