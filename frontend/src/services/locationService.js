/**
 * Location and Reverse Geocoding Service for KripaConnect
 * Primary Service Area: Pachore, Madhya Pradesh - 465683
 */

export const SERVICEABLE_CONFIG = {
  city: 'Pachore',
  alternativeSpelling: 'Pachor',
  pincode: '465683',
  state: 'Madhya Pradesh',
  centerLat: 23.7196,
  centerLng: 76.7262,
  radiusKm: 15, // Approximate delivery radius around Pachore shop
  shopName: 'KripaConnect Store, Main Market, Pachore',
}

/**
 * Calculate Haversine distance in km between two lat/lng points
 */
export function getDistanceFromLatLng(lat1, lon1, lat2, lon2) {
  const R = 6371 // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

/**
 * Real-time dynamic delivery time calculation based on distance from shop to customer
 */
export function calculateDeliveryEstimate(userLat, userLng, isServiceable) {
  // If explicitly outside Pachore
  if (isServiceable === false) {
    return {
      isDeliverable: false,
      etaNum: '--',
      etaUnit: 'Unavailable',
      etaText: 'Delivery Unavailable',
      speedLabel: 'Pachore delivery only',
      distanceKm: null,
      distanceText: null,
      shopName: SERVICEABLE_CONFIG.shopName,
    }
  }

  // If user coordinates are provided
  if (typeof userLat === 'number' && typeof userLng === 'number' && !isNaN(userLat) && !isNaN(userLng)) {
    const km = getDistanceFromLatLng(
      SERVICEABLE_CONFIG.centerLat,
      SERVICEABLE_CONFIG.centerLng,
      userLat,
      userLng
    )

    const distanceFormatted = km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`

    if (km <= 1.2) {
      return {
        isDeliverable: true,
        etaNum: '15-20',
        etaUnit: 'Minutes',
        etaText: '15–20 Mins',
        speedLabel: 'Superfast Doorstep Delivery',
        distanceKm: Number(km.toFixed(1)),
        distanceText: distanceFormatted,
        shopName: SERVICEABLE_CONFIG.shopName,
      }
    } else if (km <= 3.5) {
      return {
        isDeliverable: true,
        etaNum: '25-35',
        etaUnit: 'Minutes',
        etaText: '25–35 Mins',
        speedLabel: 'Express Town Delivery',
        distanceKm: Number(km.toFixed(1)),
        distanceText: distanceFormatted,
        shopName: SERVICEABLE_CONFIG.shopName,
      }
    } else if (km <= 7.0) {
      return {
        isDeliverable: true,
        etaNum: '35-50',
        etaUnit: 'Minutes',
        etaText: '35–50 Mins',
        speedLabel: 'Express Delivery',
        distanceKm: Number(km.toFixed(1)),
        distanceText: distanceFormatted,
        shopName: SERVICEABLE_CONFIG.shopName,
      }
    } else if (km <= SERVICEABLE_CONFIG.radiusKm) {
      return {
        isDeliverable: true,
        etaNum: '50-75',
        etaUnit: 'Minutes',
        etaText: '50–75 Mins',
        speedLabel: 'Standard Delivery',
        distanceKm: Number(km.toFixed(1)),
        distanceText: distanceFormatted,
        shopName: SERVICEABLE_CONFIG.shopName,
      }
    } else {
      // Beyond 15km
      return {
        isDeliverable: false,
        etaNum: '--',
        etaUnit: 'Unavailable',
        etaText: 'Beyond Delivery Boundary',
        speedLabel: 'Outside service area',
        distanceKm: Number(km.toFixed(1)),
        distanceText: distanceFormatted,
        shopName: SERVICEABLE_CONFIG.shopName,
      }
    }
  }

  // Default fallback for Pachore when GPS coordinates are pending
  return {
    isDeliverable: true,
    etaNum: '25-35',
    etaUnit: 'Minutes',
    etaText: '25–35 Mins',
    speedLabel: 'Express Delivery',
    distanceKm: null,
    distanceText: 'Pachore Town',
    shopName: SERVICEABLE_CONFIG.shopName,
  }
}

/**
 * Get device GPS coordinates via browser Geolocation API
 */
export function getCurrentCoordinates(options = {}) {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      return reject(new Error('Geolocation is not supported by your browser'))
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        })
      },
      (err) => {
        let message = 'Unable to retrieve location.'
        switch (err.code) {
          case err.PERMISSION_DENIED:
            message = 'Location permission was denied. Please allow location access in your browser.'
            break
          case err.POSITION_UNAVAILABLE:
            message = 'Location information is currently unavailable.'
            break
          case err.TIMEOUT:
            message = 'Request to detect location timed out.'
            break
        }
        const error = new Error(message)
        error.code = err.code
        reject(error)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
        ...options,
      }
    )
  })
}

/**
 * Reverse geocode latitude and longitude into address breakdown
 * Uses BigDataCloud client API with OpenStreetMap Nominatim as fallback
 */
export async function reverseGeocode(latitude, longitude) {
  let result = null

  // 1. Try BigDataCloud Client API (Free, fast, CORS enabled)
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
    )
    if (res.ok) {
      const data = await res.json()
      result = {
        city: data.city || data.locality || data.principalSubdivision || '',
        locality: data.locality || data.localityInfo?.administrative?.[3]?.name || '',
        pincode: data.postcode || '',
        state: data.principalSubdivision || 'Madhya Pradesh',
        country: data.countryName || 'India',
        raw: data,
      }
    }
  } catch (err) {
    console.warn('BigDataCloud reverse geocode failed, falling back to OSM:', err)
  }

  // 2. Fallback to OpenStreetMap Nominatim
  if (!result || (!result.city && !result.pincode)) {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
      )
      if (res.ok) {
        const data = await res.json()
        const a = data.address || {}
        result = {
          city: a.city || a.town || a.village || a.county || a.state_district || '',
          locality: a.suburb || a.neighbourhood || a.road || '',
          pincode: a.postcode || '',
          state: a.state || 'Madhya Pradesh',
          country: a.country || 'India',
          raw: data,
        }
      }
    } catch (err) {
      console.warn('OSM reverse geocode failed:', err)
    }
  }

  // 3. Fallback if both networks fail or return sparse info
  if (!result) {
    result = {
      city: '',
      locality: '',
      pincode: '',
      state: 'Madhya Pradesh',
      country: 'India',
    }
  }

  // Check serviceability
  const isServiceable = evaluatePachoreServiceability(result, latitude, longitude)

  return {
    ...result,
    latitude,
    longitude,
    isServiceable,
    displayCity: isServiceable ? SERVICEABLE_CONFIG.city : (result.city || 'Outside Service Area'),
    displayPincode: isServiceable ? SERVICEABLE_CONFIG.pincode : (result.pincode || ''),
  }
}

/**
 * Determine if coordinates or geocoded address belongs to Pachore (465683)
 */
export function evaluatePachoreServiceability(geoData, lat, lon) {
  // 1. PIN code match
  if (geoData?.pincode && geoData.pincode.toString().trim() === SERVICEABLE_CONFIG.pincode) {
    return true
  }

  // 2. City or Town name contains "pachor"
  const candidateNames = [
    geoData?.city,
    geoData?.locality,
    geoData?.raw?.locality,
    geoData?.raw?.address?.town,
    geoData?.raw?.address?.city,
    geoData?.raw?.address?.village,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  if (candidateNames.includes('pachor')) {
    return true
  }

  // 3. Geographic radius check (within 15km of Pachore center)
  if (typeof lat === 'number' && typeof lon === 'number') {
    const dist = getDistanceFromLatLng(
      lat,
      lon,
      SERVICEABLE_CONFIG.centerLat,
      SERVICEABLE_CONFIG.centerLng
    )
    if (dist <= SERVICEABLE_CONFIG.radiusKm) {
      return true
    }
  }

  return false
}
