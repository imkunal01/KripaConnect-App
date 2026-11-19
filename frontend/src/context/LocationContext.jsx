import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import {
  getCurrentCoordinates,
  reverseGeocode,
  calculateDeliveryEstimate,
  SERVICEABLE_CONFIG,
} from '../services/locationService'

const LocationContext = createContext(null)
const STORAGE_KEY = 'kc_user_location'

function loadStoredLocation() {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function saveStoredLocation(data) {
  if (typeof window === 'undefined') return
  try {
    if (!data) {
      window.localStorage.removeItem(STORAGE_KEY)
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    }
  } catch {
    // ignore storage quota issues
  }
}

export function LocationProvider({ children }) {
  const [stored, setStored] = useState(() => loadStoredLocation())
  const [location, setLocation] = useState(() => stored?.location || null)
  const [isServiceable, setIsServiceable] = useState(() =>
    typeof stored?.isServiceable === 'boolean' ? stored.isServiceable : null
  )
  const [status, setStatus] = useState(() => stored?.status || 'idle')
  const [errorMessage, setErrorMessage] = useState(null)

  // Sync to localStorage
  useEffect(() => {
    if (status === 'serviceable' || status === 'unserviceable') {
      saveStoredLocation({
        location,
        isServiceable,
        status,
        timestamp: Date.now(),
      })
    }
  }, [location, isServiceable, status])

  const detectLocation = useCallback(async () => {
    setStatus('detecting')
    setErrorMessage(null)

    try {
      const coords = await getCurrentCoordinates()
      const geoResult = await reverseGeocode(coords.latitude, coords.longitude)

      setLocation(geoResult)
      setIsServiceable(geoResult.isServiceable)
      setStatus(geoResult.isServiceable ? 'serviceable' : 'unserviceable')

      return geoResult
    } catch (err) {
      console.warn('Location detection failed:', err)
      const isDenied = err.code === 1 // PERMISSION_DENIED
      setStatus(isDenied ? 'denied' : 'error')
      setErrorMessage(err.message || 'Unable to detect your location.')
      return null
    }
  }, [])

  const setExploreMode = useCallback((detectedCity = 'Outside Pachore') => {
    const fallbackLocation = {
      city: detectedCity,
      pincode: '',
      state: 'Madhya Pradesh',
      isServiceable: false,
      displayCity: detectedCity,
    }
    setLocation(fallbackLocation)
    setIsServiceable(false)
    setStatus('unserviceable')
  }, [])

  const confirmPachoreManual = useCallback(() => {
    const pachoreLocation = {
      city: SERVICEABLE_CONFIG.city,
      pincode: SERVICEABLE_CONFIG.pincode,
      state: SERVICEABLE_CONFIG.state,
      isServiceable: true,
      displayCity: SERVICEABLE_CONFIG.city,
      displayPincode: SERVICEABLE_CONFIG.pincode,
    }
    setLocation(pachoreLocation)
    setIsServiceable(true)
    setStatus('serviceable')
  }, [])

  const resetLocation = useCallback(() => {
    setLocation(null)
    setIsServiceable(null)
    setStatus('idle')
    setErrorMessage(null)
    saveStoredLocation(null)
  }, [])

  const deliveryEstimate = useMemo(() => {
    return calculateDeliveryEstimate(
      location?.latitude,
      location?.longitude,
      isServiceable
    )
  }, [location?.latitude, location?.longitude, isServiceable])

  const value = {
    location,
    isServiceable,
    status,
    errorMessage,
    detectLocation,
    setExploreMode,
    confirmPachoreManual,
    resetLocation,
    serviceableCity: SERVICEABLE_CONFIG.city,
    serviceablePincode: SERVICEABLE_CONFIG.pincode,
    deliveryEstimate,
    shopConfig: SERVICEABLE_CONFIG,
  }

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>
}

export function useLocationStatus() {
  const ctx = useContext(LocationContext)
  if (!ctx) {
    throw new Error('useLocationStatus must be used within a LocationProvider')
  }
  return ctx
}

export default LocationContext
