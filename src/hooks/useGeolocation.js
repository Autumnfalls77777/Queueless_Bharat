/**
 * useGeolocation — replaces the raw navigator.geolocation calls in
 * AdminOfficeManager.jsx.  Resolves quickly with a fallback so the
 * "Detecting coordinates…" spinner never hangs forever.
 *
 * Usage:
 *   const { center, locationReady, locationError } = useGeolocation();
 */
import { useState, useEffect } from 'react';

// Default to New Delhi if the browser won't / can't share location
const DEFAULT_CENTER = [28.6139, 77.2090];
const GEOLOCATION_TIMEOUT_MS = 8000;

export function useGeolocation(fallbackCenter = DEFAULT_CENTER) {
  const [center, setCenter] = useState(null);
  const [locationReady, setLocationReady] = useState(false);
  const [locationError, setLocationError] = useState(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      setCenter(fallbackCenter);
      setLocationError('Geolocation not supported — using default location');
      setLocationReady(true);
      return;
    }

    // Hard timeout so we never spin forever
    const fallbackTimer = setTimeout(() => {
      if (!locationReady) {
        setCenter(fallbackCenter);
        setLocationError('Location timed out — showing default area');
        setLocationReady(true);
      }
    }, GEOLOCATION_TIMEOUT_MS);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        clearTimeout(fallbackTimer);
        setCenter([pos.coords.latitude, pos.coords.longitude]);
        setLocationError(null);
        setLocationReady(true);
      },
      (err) => {
        clearTimeout(fallbackTimer);
        setCenter(fallbackCenter);
        setLocationError(`Location unavailable (${err.message}) — showing default area`);
        setLocationReady(true);
      },
      { timeout: GEOLOCATION_TIMEOUT_MS - 500, maximumAge: 60_000 }
    );

    return () => clearTimeout(fallbackTimer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return { center, locationReady, locationError };
}
