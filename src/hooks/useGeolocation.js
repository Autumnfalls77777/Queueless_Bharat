/**
 * useGeolocation — resolves quickly with a fallback so the
 * "Detecting coordinates…" spinner never hangs forever.
 *
 * Exports both the new API (center / locationReady / locationError)
 * and a compatibility shim for code that uses:
 *   const { location, requestLocation } = useGeolocation();
 *   requestLocation().then(([lat, lng]) => ...)
 */
import { useState, useEffect, useCallback, useRef } from 'react';

const DEFAULT_CENTER = [23.3022, 81.3568];
const GEOLOCATION_TIMEOUT_MS = 8000;

function readCachedLocation(fallbackCenter) {
  try {
    const cached = localStorage.getItem('locationCache') || localStorage.getItem('userCoords');
    if (!cached) return fallbackCenter;
    const parsed = JSON.parse(cached);
    if (Array.isArray(parsed) && Number.isFinite(Number(parsed[0])) && Number.isFinite(Number(parsed[1]))) {
      return [Number(parsed[0]), Number(parsed[1])];
    }
  } catch {
    // Ignore corrupt cached coordinates.
  }
  return fallbackCenter;
}

function persistLocation(coords) {
  try {
    localStorage.setItem('locationCache', JSON.stringify(coords));
    localStorage.setItem('userCoords', JSON.stringify(coords));
    localStorage.setItem('locationSet', 'true');
  } catch {
    // Storage can be unavailable; in-memory state still works.
  }
}

export function useGeolocation(fallbackCenter = DEFAULT_CENTER) {
  const initialCenter = readCachedLocation(fallbackCenter);
  const [center, setCenter] = useState(initialCenter);
  const [locationReady, setLocationReady] = useState(false);
  const [locationError, setLocationError] = useState(null);
  // Store resolved coords so requestLocation() can return immediately if already known
  const resolvedRef = useRef(initialCenter);

  useEffect(() => {
    if (!navigator.geolocation) {
      resolvedRef.current = initialCenter;
      setCenter(initialCenter);
      setLocationError('Geolocation not supported — using default location');
      setLocationReady(true);
      return;
    }

    const fallbackTimer = setTimeout(() => {
      if (!resolvedRef.current) {
        resolvedRef.current = initialCenter;
        setCenter(initialCenter);
        setLocationError('Location timed out — showing default area');
        setLocationReady(true);
      }
    }, GEOLOCATION_TIMEOUT_MS);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        clearTimeout(fallbackTimer);
        const coords = [pos.coords.latitude, pos.coords.longitude];
        resolvedRef.current = coords;
        persistLocation(coords);
        setCenter(coords);
        setLocationError(null);
        setLocationReady(true);
      },
      (err) => {
        clearTimeout(fallbackTimer);
        resolvedRef.current = initialCenter;
        setCenter(initialCenter);
        setLocationError(`Location unavailable (${err.message}) — showing default area`);
        setLocationReady(true);
      },
      { timeout: GEOLOCATION_TIMEOUT_MS - 500, maximumAge: 60_000 }
    );

    return () => clearTimeout(fallbackTimer);
  }, []);

  /**
   * Compatibility shim: returns a Promise<[lat, lng]>.
   * If location is already resolved, resolves immediately.
   * Otherwise waits up to GEOLOCATION_TIMEOUT_MS then falls back.
   */
  const requestLocation = useCallback(() => {
    if (resolvedRef.current) {
      return Promise.resolve(resolvedRef.current);
    }

    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(initialCenter);
        return;
      }

      const timer = setTimeout(() => {
        resolve(initialCenter);
      }, GEOLOCATION_TIMEOUT_MS);

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          clearTimeout(timer);
          const coords = [pos.coords.latitude, pos.coords.longitude];
          resolvedRef.current = coords;
          persistLocation(coords);
          setCenter(coords);
          setLocationError(null);
          setLocationReady(true);
          resolve(coords);
        },
        (err) => {
          clearTimeout(timer);
          setLocationError(`Location unavailable (${err.message}) â€” using saved/default area`);
          resolve(initialCenter);
        },
        { timeout: GEOLOCATION_TIMEOUT_MS - 500, maximumAge: 60_000 }
      );
    });
  }, [initialCenter]);

  return {
    // New API
    center,
    locationReady,
    locationError,
    // Compat API (AdminOfficeManager uses these)
    location: center,
    requestLocation,
  };
}
