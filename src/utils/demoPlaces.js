const SHADHOL_CENTER = [23.3022, 81.3568];

const SHADHOL_PLACES = [
  { name: 'Shrivastava Hospital', type: 'hospital', address: 'Burhar Road, Shahdol', lat: 23.3047, lng: 81.3465 },
  { name: 'Mewar Hospital Shahdol', type: 'hospital', address: 'Burhar Road, Shahdol', lat: 23.3042, lng: 81.3596 },
  { name: 'NMSI Ramabai Hospital Shahdol', type: 'hospital', address: 'Burhar Road, Shahdol', lat: 23.3048, lng: 81.3704 },
  { name: 'Devanta Hospital', type: 'hospital', address: 'Shahdol Local Area', lat: 23.2982, lng: 81.3513 },
  { name: 'Shahdol Railway Station', type: 'railway', address: 'Railway Station Road, Shahdol', lat: 23.2899, lng: 81.3514 },
  { name: 'Collectorate Office Shahdol', type: 'government', address: 'Collectorate Campus, Shahdol', lat: 23.2964, lng: 81.3616 },
  { name: 'District Hospital Shahdol', type: 'hospital', address: 'Shahdol, Madhya Pradesh', lat: 23.3079, lng: 81.3538 },
  { name: 'State Bank of India Shahdol', type: 'bank', address: 'Main Market, Shahdol', lat: 23.3008, lng: 81.3548 },
  { name: 'RTO Office Shahdol', type: 'rto', address: 'Transport Office Area, Shahdol', lat: 23.3134, lng: 81.3656 },
  { name: 'Aadhaar Seva Kendra Shahdol', type: 'aadhaar', address: 'Public Service Centre, Shahdol', lat: 23.2989, lng: 81.3578 },
];

const GENERIC_PLACES = [
  { name: 'District Hospital', type: 'hospital', address: 'Nearby hospital', dLat: 0.006, dLng: -0.004 },
  { name: 'Government Office', type: 'government', address: 'Nearby government office', dLat: -0.005, dLng: 0.006 },
  { name: 'Railway Station', type: 'railway', address: 'Nearby railway station', dLat: -0.012, dLng: -0.006 },
  { name: 'State Bank Branch', type: 'bank', address: 'Nearby bank branch', dLat: 0.004, dLng: 0.004 },
  { name: 'RTO Office', type: 'rto', address: 'Nearby transport office', dLat: 0.011, dLng: 0.009 },
  { name: 'Aadhaar Seva Kendra', type: 'aadhaar', address: 'Nearby Aadhaar centre', dLat: -0.004, dLng: 0.002 },
];

export function haversineKm(aLat, aLng, bLat, bLng) {
  const toRad = (value) => (value * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const lat1 = toRad(aLat);
  const lat2 = toRad(bLat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(h));
}

export function isNearShahdol(center, thresholdKm = 80) {
  if (!Array.isArray(center)) return false;
  return haversineKm(center[0], center[1], SHADHOL_CENTER[0], SHADHOL_CENTER[1]) <= thresholdKm;
}

export function getDemoFallbackPlaces(center = SHADHOL_CENTER, radiusKm = 5, activeCategory = 'all') {
  const normalizedCategory = (activeCategory || 'all').toLowerCase();
  const source = isNearShahdol(center)
    ? SHADHOL_PLACES
    : GENERIC_PLACES.map((place) => ({
        name: place.name,
        type: place.type,
        address: place.address,
        lat: center[0] + place.dLat,
        lng: center[1] + place.dLng,
      }));

  return source
    .map((place, index) => ({
      id: `demo-${place.type}-${index}-${place.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name: place.name,
      type: place.type,
      category: place.type,
      address: place.address,
      location: place.address,
      city: isNearShahdol(center) ? 'Shahdol' : 'Nearby Area',
      lat: place.lat,
      lng: place.lng,
      latitude: place.lat,
      longitude: place.lng,
      crowdLevel: null,
      currentQueue: null,
      avgWait: null,
      maxCapacity: null,
      currentOccupancy: null,
      status: 'open',
      rating: '4.0',
      distance: `${haversineKm(center[0], center[1], place.lat, place.lng).toFixed(1)} km`,
      travelTime: '10 min',
      openHours: '9:00 AM - 5:00 PM',
      services: ['General Service'],
      rawServices: [],
      rawCameras: [],
      cctvFeeds: [],
      cctvFeed: null,
      monitoringAvailable: false,
      mlActive: false,
      aiPrediction: null,
    }))
    .filter((place) => normalizedCategory === 'all' || place.type === normalizedCategory)
    .filter((place) => haversineKm(center[0], center[1], place.lat, place.lng) <= Math.max(radiusKm, 2));
}

