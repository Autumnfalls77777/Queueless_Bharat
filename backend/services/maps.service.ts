import Redis from 'ioredis';

// Initialize a persistent high-speed connection loop to your Redis instance
const redis = new Redis({
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: Number(process.env.REDIS_PORT) || 6349,
});

interface TravelParams {
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
}

/**
 * Resolves the travel duration between coordinates, utilizing an aggressive 
 * Redis cache-aside framework to prevent redundant external API hits.
 */
export async function getCachedTravelTime(params: TravelParams): Promise<number> {
  const { originLat, originLng, destLat, destLng } = params;
  
  // 1. Create a standardized precision coordinate cache-key string
  // Rounding coordinates slightly ensures high hit-rates for nearby citizens
  const cacheKey = `travel:${originLat.toFixed(3)},${originLng.toFixed(3)}->${destLat.toFixed(3)},${destLng.toFixed(3)}`;
  const lockKey = `${cacheKey}:mutex`;

  // 2. Read from cache memory instantly
  const cachedValue = await redis.get(cacheKey);
  if (cachedValue) {
    return parseInt(cachedValue, 10); // Return travel duration in minutes
  }

  // 3. Mutex Locking Guard: Prevent Cache Stampedes / Thundering Herd problems
  // Attempt to acquire an atomic distributed execution lock for 5 seconds
  const acquireLock = await redis.set(lockKey, 'locked', 'NX', 'EX', 5);

  if (!acquireLock) {
    // If lock is active, another concurrent request is fetching the data right now.
    // Backoff for 250ms and recursively poll the cache asset safely
    await new Promise((resolve) => setTimeout(resolve, 250));
    return getCachedTravelTime(params);
  }

  try {
    console.log(`📡 [API Request] Cache miss for key: ${cacheKey}. Hitting Google Maps API...`);
    
    // 4. Dispatch transaction payload to Google Maps Distance Matrix
    const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${originLat},${originLng}&destinations=${destLat},${destLng}&key=${process.env.GOOGLE_MAPS_API_KEY}`;
    const response = await fetch(url);
    const data = await response.json();

    // Parse travel duration safely (Default to a 20-minute fallback if geolocation fails)
    let travelDurationMinutes = 20;
    if (data.rows?.[0]?.elements?.[0]?.status === 'OK') {
      const durationSeconds = data.rows[0].elements[0].duration.value;
      travelDurationMinutes = Math.ceil(durationSeconds / 60);
    }

    // 5. Commit evaluated dataset to Redis cache with a strict 15-minute expiration window
    await redis.set(cacheKey, travelDurationMinutes.toString(), 'EX', 15 * 60);

    return travelDurationMinutes;
  } catch (error) {
    console.error('Maps Aggregator Failed:', error);
    return 20; // Structural resilience: Return robust baseline fallback on API dropouts
  } finally {
    // 6. Release the mutex lock asset unconditionally
    await redis.del(lockKey);
  }
}

import { mapsCircuitBreaker } from '../utils/circuitBreaker.js';

export async function getResilientTravelTime(params: any): Promise<number> {
  // Hardcoded engineering fallback (e.g., 25 minutes standard travel calculation matrix)
  const structuralFallback = () => 25; 

  return mapsCircuitBreaker.execute(async () => {
    // Put your original Google Maps fetch and Redis lookup code right here
    // If it throws an error or times out, the circuit breaker safely intercepts it
    return await getCachedTravelTime(params);
  }, structuralFallback);
}