// This file now ONLY contains the static list of registered offices.
// ALL monitoring data, queue sizes, and statuses MUST come from the ML Backend.

export const REGISTERED_PLACES = [
  {
    id: 'OFC001', // Matched with Python backend default office-id
    name: 'New Delhi Main Hospital',
    category: 'hospital',
    location: 'Connaught Place, New Delhi',
    // Removed all fake crowd and monitoring data
  },
  {
    id: 'OFC002',
    name: 'South Zone RTO Office',
    category: 'rto',
    location: 'Saket, New Delhi',
  },
  {
    id: 'OFC003',
    name: 'Central Aadhaar Seva Kendra',
    category: 'aadhaar',
    location: 'Karol Bagh, New Delhi',
  },
  {
    id: 'OFC004',
    name: 'State Bank of India Main Branch',
    category: 'bank',
    location: 'Parliament Street, New Delhi',
  }
];
