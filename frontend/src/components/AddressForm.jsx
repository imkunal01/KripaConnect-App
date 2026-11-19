import React, { useEffect, useRef } from 'react'
import {
  FiMapPin,
  FiCheckCircle,
  FiAlertTriangle,
  FiRefreshCw,
  FiLock,
  FiNavigation,
} from 'react-icons/fi'
import { useLocationStatus } from '../context/LocationContext.jsx'
import './AddressForm.css'

export default function AddressForm({ value, onChange, disabled, onLocationStatusChange }) {
  const v = value || {}
  const {
    location,
    isServiceable,
    status,
    errorMessage,
    detectLocation,
    confirmPachoreManual,
    serviceableCity,
    serviceablePincode,
    deliveryEstimate,
  } = useLocationStatus()

  const hasAutoTriggered = useRef(false)

  function setField(key, val) {
    onChange({ ...v, [key]: val })
  }

  // Trigger automatic location pickup on mount if not already determined
  useEffect(() => {
    if (!hasAutoTriggered.current && status === 'idle') {
      hasAutoTriggered.current = true
      detectLocation()
    }
  }, [status, detectLocation])

  // Inform parent of status change if callback provided
  useEffect(() => {
    if (onLocationStatusChange) {
      onLocationStatusChange({ status, isServiceable, location })
    }
  }, [status, isServiceable, location, onLocationStatusChange])

  // When location is serviceable, auto-populate city, pincode, state, and address line locality
  useEffect(() => {
    if (isServiceable) {
      const updates = {}
      if (v.city !== serviceableCity) updates.city = serviceableCity
      if (v.state !== 'Madhya Pradesh') updates.state = 'Madhya Pradesh'
      if (v.pincode !== serviceablePincode) updates.pincode = serviceablePincode

      // If user has not typed an address line yet, suggest detected locality
      if (!v.addressLine && location?.locality) {
        updates.addressLine = location.locality
      }

      if (Object.keys(updates).length > 0) {
        onChange({ ...v, ...updates })
      }
    }
  }, [isServiceable, location, serviceableCity, serviceablePincode])

  return (
    <div className="address-form">
      {/* City Delivery Badge */}
      <div className="city-delivery-badge">
        <div className="badge-left">
          <span className="badge-dot" />
          <span>
            Exclusive delivery area: <strong>{serviceableCity}, Madhya Pradesh ({serviceablePincode})</strong>
          </span>
        </div>
        <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Single-City Service</span>
      </div>

      {/* Automatic GPS Location Detection Box */}
      <div
        className={`location-pickup-box ${
          status === 'detecting'
            ? 'detecting'
            : isServiceable === true
            ? 'serviceable'
            : isServiceable === false
            ? 'unserviceable'
            : status === 'error' || status === 'denied'
            ? 'error'
            : ''
        }`}
      >
        <div className="location-pickup-header">
          <div className="location-pickup-info">
            <div className="location-icon-wrapper">
              {status === 'detecting' ? (
                <FiRefreshCw className="spin-icon" />
              ) : isServiceable === true ? (
                <FiCheckCircle />
              ) : isServiceable === false ? (
                <FiAlertTriangle />
              ) : (
                <FiNavigation />
              )}
            </div>

            <div className="location-pickup-text">
              {status === 'detecting' && (
                <>
                  <h4>Detecting your location...</h4>
                  <p>Acquiring GPS coordinates to verify delivery in {serviceableCity}.</p>
                </>
              )}

              {isServiceable === true && (
                <>
                  <h4>Location Verified: {serviceableCity} ({serviceablePincode})</h4>
                  <p>
                    {location?.locality
                      ? `Detected area: ${location.locality}. Fast delivery is available!`
                      : `You are within our delivery boundary. Doorstep delivery is active.`}
                  </p>
                </>
              )}

              {isServiceable === false && (
                <>
                  <h4 style={{ color: '#b45309' }}>Our services are not in your city yet</h4>
                  <p>
                    Detected location: <strong>{location?.displayCity || 'Outside Pachore'}</strong>. We
                    currently deliver only within {serviceableCity} ({serviceablePincode}).
                  </p>
                </>
              )}

              {(status === 'error' || status === 'denied') && (
                <>
                  <h4 style={{ color: '#b91c1c' }}>Location Access Needed</h4>
                  <p>{errorMessage || 'Please enable browser GPS to verify service availability.'}</p>
                </>
              )}

              {status === 'idle' && (
                <>
                  <h4>Automatic Delivery Location</h4>
                  <p>Click below to verify if your location is within {serviceableCity}.</p>
                </>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="location-pickup-btn"
              onClick={() => detectLocation()}
              disabled={disabled || status === 'detecting'}
            >
              <FiRefreshCw className={status === 'detecting' ? 'spin-icon' : ''} />
              <span>{status === 'detecting' ? 'Detecting…' : 'Re-detect Location'}</span>
            </button>

            {isServiceable === false && (
              <button
                type="button"
                className="location-pickup-btn"
                onClick={confirmPachoreManual}
                title="If you are currently residing in Pachore"
              >
                <span>I live in Pachore</span>
              </button>
            )}
          </div>
        </div>

        {/* Mismatch Warning Alert */}
        {isServiceable === false && (
          <div className="location-mismatch-banner">
            <strong>⚠️ Service Boundary Notice</strong>
            Our delivery services are currently active exclusively in <strong>{serviceableCity} ({serviceablePincode})</strong>.
            You can continue in <strong>Explore-Only Mode</strong> to browse products, specifications, and prices, but purchasing and checkout will be disabled.
          </div>
        )}

        {/* Auto-filled tags (replacing manual city/pincode inputs) */}
        {isServiceable === true && (
          <div className="location-locked-tags">
            <span className="locked-tag highlight">
              <FiCheckCircle /> City: {serviceableCity}
            </span>
            <span className="locked-tag highlight">
              <FiLock /> PIN: {serviceablePincode}
            </span>
            <span className="locked-tag">
              State: Madhya Pradesh
            </span>
            {location?.locality && (
              <span className="locked-tag">
                Area: {location.locality}
              </span>
            )}
            {deliveryEstimate?.etaText && (
              <span className="locked-tag highlight">
                ⚡ ETA: {deliveryEstimate.etaText} {deliveryEstimate.distanceText ? `(${deliveryEstimate.distanceText} from shop)` : ''}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Contact Details */}
      <div className="field-grid-2">
        <div className="field">
          <label>Full Name *</label>
          <input
            value={v.name || ''}
            onChange={(e) => setField('name', e.target.value)}
            disabled={disabled}
            placeholder="e.g. Rahul Sharma"
            required
          />
        </div>

        <div className="field">
          <label>Phone Number *</label>
          <input
            value={v.phone || ''}
            onChange={(e) => setField('phone', e.target.value)}
            disabled={disabled}
            placeholder="e.g. 9876543210"
            type="tel"
            maxLength={10}
            required
          />
        </div>
      </div>

      {/* Doorstep Delivery Details (House / Flat / Landmark) */}
      <div className="field">
        <label>House / Flat No., Building & Street Landmark *</label>
        <input
          value={v.addressLine || ''}
          onChange={(e) => setField('addressLine', e.target.value)}
          disabled={disabled || isServiceable === false}
          placeholder="e.g. House No. 42, Near Main Market, Pachore"
          required
        />
        <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
          City and PIN Code are automatically set to <strong>{serviceableCity} ({serviceablePincode})</strong>.
        </span>
      </div>
    </div>
  )
}
