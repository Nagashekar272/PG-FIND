import React from 'react';

function PgCard({ pg, onViewDetails, onGetDirections }) {
  const {
    name,
    city,
    area,
    address,
    pgType,
    startingPrice,
    amenities = [],
    rating = 4.0,
    imageUrl
  } = pg;

  // Render type label with style class
  const typeClass = pgType ? pgType.toLowerCase() : 'coliving';

  // Render price format
  const formattedPrice = startingPrice ? startingPrice.toLocaleString('en-IN') : 'N/A';

  // Display top 3 amenities and a count for the rest
  const visibleAmenities = amenities.slice(0, 3);
  const extraAmenitiesCount = amenities.length - 3;

  return (
    <div className="pg-card" onClick={onViewDetails}>
      <div style={{ position: 'relative' }}>
        <img 
          src={imageUrl || 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80'} 
          alt={name} 
          className="pg-card-image"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80';
          }}
        />
        <span className={`pg-card-badge ${typeClass}`}>
          {pgType}
        </span>
        <span className="pg-card-rating">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
          </svg>
          {rating.toFixed(1)}
        </span>
      </div>

      <div className="pg-card-content">
        <span className="pg-card-area">{area}, {city}</span>
        <h3 className="pg-card-title">{name}</h3>
        <p className="pg-card-address">{address}</p>
        
        <div className="pg-card-amenities">
          {visibleAmenities.map((amenity, idx) => (
            <span key={idx} className="pg-card-amenity-tag">{amenity}</span>
          ))}
          {extraAmenitiesCount > 0 && (
            <span className="pg-card-amenity-tag" style={{ background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent-hover)' }}>
              +{extraAmenitiesCount} more
            </span>
          )}
        </div>

        <div className="pg-card-footer">
          <div className="pg-card-price">
            <span className="pg-card-price-label">Starts from</span>
            <span className="pg-card-price-amount">₹{formattedPrice}<span>/mo</span></span>
          </div>
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <button 
              type="button"
              className="btn btn-secondary" 
              onClick={(e) => {
                e.stopPropagation();
                if (onGetDirections) onGetDirections();
              }}
              style={{ padding: '0.4rem 0.6rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              title="Get directions on map"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ color: 'var(--primary)' }}>
                <polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>
              </svg>
            </button>
            <button 
              type="button"
              className="btn btn-secondary" 
              style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
            >
              Details
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PgCard;
