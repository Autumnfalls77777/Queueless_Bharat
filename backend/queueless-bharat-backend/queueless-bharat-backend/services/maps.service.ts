import Redis from 'ioredis';
import { mapsCircuitBreaker } from '../utils/circuitBreaker.js';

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

export async function getCachedTravelTime(params: TravelParams): Promise<number> {
    const { originLat, originLng, destLat, destLng } = params;

    const cacheKey = `travel:${originLat.toFixed(3)},${originLng.toFixed(3)}->${destLat.toFixed(3)},${destLng.toFixed(3)}`;
    const lockKey = `${cacheKey}:mutex`;

    const cachedValue = await redis.get(cacheKey);
    if (cachedValue) {
        return parseInt(cachedValue, 10);
    }

    const acquireLock = await redis.set(lockKey, 'locked', 'EX', 5, 'NX');

    if (!acquireLock) {
        await new Promise((resolve) => setTimeout(resolve, 250));
        return getCachedTravelTime(params);
    }

    try {
        console.log(`📡 [API Request] Cache miss for key: ${cacheKey}. Hitting Google Maps API...`);

        const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${originLat},${originLng}&destinations=${destLat},${destLng}&key=${process.env.GOOGLE_MAPS_API_KEY}`;
        const response = await fetch(url);
        const data = await response.json();

        let travelDurationMinutes = 20;
        if (data.rows?.[0]?.elements?.[0]?.status === 'OK') {
            const durationSeconds = data.rows[0].elements[0].duration.value;
            travelDurationMinutes = Math.ceil(durationSeconds / 60);
        }

        await redis.set(cacheKey, travelDurationMinutes.toString(), 'EX', 15 * 60);

        return travelDurationMinutes;
    } catch (error) {
        console.error('Maps Aggregator Failed:', error);
        return 20;
    } finally {
        await redis.del(lockKey);
    }
}

export async function getResilientTravelTime(params: any): Promise<number> {
    const structuralFallback = () => 25;

    return mapsCircuitBreaker.execute(async () => {
        return await getCachedTravelTime(params);
    }, structuralFallback);
}
