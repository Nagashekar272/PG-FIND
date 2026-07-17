import React from 'react';

const AMENITIES_LIST = [
  "Wi-Fi", "AC", "Food", "Power Backup", "Gym", 
  "Geyser", "Parking", "Security", "Washing Machine", "Housekeeping"
];

function SearchFilterPanel({
  selectedType,
  onTypeChange,
  maxPrice,
  onPriceChange,
  selectedAmenities,
  onAmenityToggle,
  onClearFilters
}) {
  return (
    <aside className="filter-sidebar">
      <div className="filter-section">
        <h3>
          Filter by Type
          {(selectedType) && (
            <button className="clear-btn" onClick={() => onTypeChange('')}>Clear</button>
          )}
        </h3>
        <div className="gender-filters">
          <button 
            type="button"
            className={`gender-btn ${selectedType === 'Boys' ? 'active' : ''}`}
            onClick={() => onTypeChange(selectedType === 'Boys' ? '' : 'Boys')}
          >
            Boys
          </button>
          <button 
            type="button"
            className={`gender-btn ${selectedType === 'Girls' ? 'active' : ''}`}
            onClick={() => onTypeChange(selectedType === 'Girls' ? '' : 'Girls')}
          >
            Girls
          </button>
          <button 
            type="button"
            className={`gender-btn ${selectedType === 'Coliving' ? 'active' : ''}`}
            onClick={() => onTypeChange(selectedType === 'Coliving' ? '' : 'Coliving')}
          >
            Coliving
          </button>
        </div>
      </div>

      <div className="filter-section">
        <h3>
          Max Monthly Rent
          {maxPrice < 25000 && (
            <button className="clear-btn" onClick={() => onPriceChange(25000)}>Reset</button>
          )}
        </h3>
        <div className="price-range">
          <input 
            type="range" 
            min="5000" 
            max="25000" 
            step="500"
            value={maxPrice} 
            onChange={(e) => onPriceChange(Number(e.target.value))}
            className="price-slider"
          />
          <div className="price-values">
            <span>₹5,000</span>
            <span style={{color: 'var(--primary)', fontWeight: '700'}}>₹{maxPrice.toLocaleString('en-IN')}</span>
            <span>₹25,000</span>
          </div>
        </div>
      </div>

      <div className="filter-section">
        <h3>
          Amenities
          {selectedAmenities.length > 0 && (
            <button className="clear-btn" onClick={() => onClearFilters('amenities')}>Clear</button>
          )}
        </h3>
        <div className="amenity-checkboxes">
          {AMENITIES_LIST.map(amenity => (
            <label key={amenity} className="checkbox-label">
              <input 
                type="checkbox" 
                checked={selectedAmenities.includes(amenity)}
                onChange={() => onAmenityToggle(amenity)}
              />
              <span>{amenity}</span>
            </label>
          ))}
        </div>
      </div>

      <button 
        type="button"
        className="btn btn-secondary" 
        style={{width: '100%', marginTop: '0.5rem'}}
        onClick={() => onClearFilters('all')}
      >
        Reset All Filters
      </button>
    </aside>
  );
}

export default SearchFilterPanel;
