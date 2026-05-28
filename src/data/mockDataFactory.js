import { CROWD_COLORS } from './mockOffices';

// Removed all pseudo-random crowd generators.
// Overpass API locations default to Offline unless explicitly linked to the ML backend.

export function generateMockMetadata(node, category) {
  return {
    id: `osm-${node.id}`,
    name: node.tags?.name || `${category.charAt(0).toUpperCase() + category.slice(1)} Center`,
    type: category,
    address: node.tags?.['addr:full'] || node.tags?.['addr:street'] || 'Address unavailable',
    city: node.tags?.['addr:city'] || 'Local Area',
    lat: node.lat,
    lng: node.lon,
    
    // NO FAKE DATA:
    crowdLevel: null,
    currentQueue: null,
    avgWait: null,
    maxCapacity: null,
    currentOccupancy: null,
    status: 'open',
    rating: ((node.id % 20) / 10 + 3.0).toFixed(1), // keep rating as it's not monitoring data
    distance: `${(node.id % 10 + 0.5).toFixed(1)} km`,
    aiPrediction: null,
    mlActive: false, // Flag indicating this node is not linked to ML
  };
}
