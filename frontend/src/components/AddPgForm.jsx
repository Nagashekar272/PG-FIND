import React, { useState } from 'react';

const AMENITIES_LIST = [
  "Wi-Fi", "AC", "Food", "Power Backup", "Gym", 
  "Geyser", "Parking", "Security", "Washing Machine", "Housekeeping"
];

const SHARING_OPTIONS = ["Single", "Double", "Triple", "Quadruple"];

// Default stock images to cycle through based on selections
const DEFAULT_IMAGES = [
  "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=800&q=80"
];

function AddPgForm({ onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    name: '',
    city: 'Hyderabad',
    area: '',
    address: '',
    pgType: 'Coliving',
    startingPrice: '',
    contactNumber: '',
    contactEmail: '',
    imageUrl: '',
    description: ''
  });

  const [selectedSharing, setSelectedSharing] = useState(['Double']);
  const [selectedAmenities, setSelectedAmenities] = useState(['Wi-Fi', 'Security', 'Housekeeping']);
  const [errors, setErrors] = useState({});

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const handleSharingToggle = (option) => {
    setSelectedSharing(prev => {
      if (prev.includes(option)) {
        // keep at least one
        if (prev.length === 1) return prev;
        return prev.filter(item => item !== option);
      } else {
        return [...prev, option];
      }
    });
  };

  const handleAmenityToggle = (amenity) => {
    setSelectedAmenities(prev => {
      if (prev.includes(amenity)) {
        return prev.filter(item => item !== amenity);
      } else {
        return [...prev, amenity];
      }
    });
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'PG Name is required';
    if (!formData.area.trim()) newErrors.area = 'Area/Locality is required';
    if (!formData.address.trim()) newErrors.address = 'Full address is required';
    
    if (!formData.startingPrice) {
      newErrors.startingPrice = 'Starting price is required';
    } else if (Number(formData.startingPrice) <= 0) {
      newErrors.startingPrice = 'Price must be greater than zero';
    }

    if (!formData.contactNumber.trim()) {
      newErrors.contactNumber = 'Contact number is required';
    } else if (!/^\+?[0-9\s\-]{10,15}$/.test(formData.contactNumber.trim())) {
      newErrors.contactNumber = 'Enter a valid phone number (10-12 digits)';
    }

    if (!formData.contactEmail.trim()) {
      newErrors.contactEmail = 'Contact email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.contactEmail)) {
      newErrors.contactEmail = 'Enter a valid email address';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    // Pick a default image if not specified
    let finalImageUrl = formData.imageUrl.trim();
    if (!finalImageUrl) {
      const idx = Math.floor(Math.random() * DEFAULT_IMAGES.length);
      finalImageUrl = DEFAULT_IMAGES[idx];
    }

    const submissionData = {
      ...formData,
      startingPrice: Number(formData.startingPrice),
      sharingOptions: selectedSharing,
      amenities: selectedAmenities,
      imageUrl: finalImageUrl,
      rating: 4.0 + Math.random() * 0.9 // Random seed rating between 4.0 and 4.9
    };

    onSubmit(submissionData);
  };

  return (
    <div className="form-container">
      <div className="form-header">
        <h2>List Your PG Property</h2>
        <p>Fill out the details below to publish your accommodation for seekers</p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <div className="form-group form-group-full">
            <label htmlFor="name">Property / PG Name*</label>
            <input 
              type="text" 
              id="name"
              name="name" 
              value={formData.name} 
              onChange={handleInputChange} 
              placeholder="e.g. Stanza Living Boston House"
              style={errors.name ? { borderColor: 'var(--danger)' } : {}}
            />
            {errors.name && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.name}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="city">City*</label>
            <select id="city" name="city" value={formData.city} onChange={handleInputChange}>
              <option value="Hyderabad">Hyderabad</option>
              <option value="Bangalore">Bangalore</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="area">Area / Locality*</label>
            <input 
              type="text" 
              id="area"
              name="area" 
              value={formData.area} 
              onChange={handleInputChange} 
              placeholder="e.g. Madhapur or Koramangala"
              style={errors.area ? { borderColor: 'var(--danger)' } : {}}
            />
            {errors.area && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.area}</span>}
          </div>

          <div className="form-group form-group-full">
            <label htmlFor="address">Full Address*</label>
            <input 
              type="text" 
              id="address"
              name="address" 
              value={formData.address} 
              onChange={handleInputChange} 
              placeholder="e.g. Plot 43, Kavuri Hills Phase 2, Near Metro Station..."
              style={errors.address ? { borderColor: 'var(--danger)' } : {}}
            />
            {errors.address && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.address}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="pgType">PG Type (Allowed Residents)*</label>
            <select id="pgType" name="pgType" value={formData.pgType} onChange={handleInputChange}>
              <option value="Coliving">Coliving (Unisex)</option>
              <option value="Boys">Boys Only</option>
              <option value="Girls">Girls Only</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="startingPrice">Starting Rent (₹ / Month)*</label>
            <input 
              type="number" 
              id="startingPrice"
              name="startingPrice" 
              value={formData.startingPrice} 
              onChange={handleInputChange} 
              placeholder="e.g. 8500"
              style={errors.startingPrice ? { borderColor: 'var(--danger)' } : {}}
            />
            {errors.startingPrice && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.startingPrice}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="contactNumber">Owner Mobile Number*</label>
            <input 
              type="tel" 
              id="contactNumber"
              name="contactNumber" 
              value={formData.contactNumber} 
              onChange={handleInputChange} 
              placeholder="e.g. 9876543210"
              style={errors.contactNumber ? { borderColor: 'var(--danger)' } : {}}
            />
            {errors.contactNumber && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.contactNumber}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="contactEmail">Owner Email Address*</label>
            <input 
              type="email" 
              id="contactEmail"
              name="contactEmail" 
              value={formData.contactEmail} 
              onChange={handleInputChange} 
              placeholder="e.g. info@property.com"
              style={errors.contactEmail ? { borderColor: 'var(--danger)' } : {}}
            />
            {errors.contactEmail && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.contactEmail}</span>}
          </div>

          <div className="form-group form-group-full">
            <label htmlFor="imageUrl">Photo URL (Optional)</label>
            <input 
              type="url" 
              id="imageUrl"
              name="imageUrl" 
              value={formData.imageUrl} 
              onChange={handleInputChange} 
              placeholder="e.g. https://images.unsplash.com/... (leave blank for default)"
            />
          </div>

          <div className="form-group form-group-full">
            <label>Available Sharing Options* (Select at least one)</label>
            <div className="form-checkbox-grid">
              {SHARING_OPTIONS.map(option => (
                <label key={option} className="checkbox-label">
                  <input 
                    type="checkbox" 
                    checked={selectedSharing.includes(option)}
                    onChange={() => handleSharingToggle(option)}
                  />
                  <span>{option} Sharing</span>
                </label>
              ))}
            </div>
          </div>

          <div className="form-group form-group-full">
            <label>Amenities Included</label>
            <div className="form-checkbox-grid">
              {AMENITIES_LIST.map(amenity => (
                <label key={amenity} className="checkbox-label">
                  <input 
                    type="checkbox" 
                    checked={selectedAmenities.includes(amenity)}
                    onChange={() => handleAmenityToggle(amenity)}
                  />
                  <span>{amenity}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="form-group form-group-full">
            <label htmlFor="description">Description / Rules / Area Perks</label>
            <textarea 
              id="description"
              name="description" 
              value={formData.description} 
              onChange={handleInputChange} 
              rows="4" 
              placeholder="Provide information about food timings, curfew times, exact distance to metro stations, deposit details etc..."
            ></textarea>
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Submit Listing
          </button>
        </div>
      </form>
    </div>
  );
}

export default AddPgForm;
