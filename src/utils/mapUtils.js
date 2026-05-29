import L from 'leaflet';

export const TYPE_ICONS = {
  aadhaar: '🪪',
  rto: '🚗',
  bank: '🏦',
  railway: '🚂',
  hospital: '🏥',
  government: '🏛️',
};

export const getCrowdColor = (level) => {
  if (level === 'heavy' || level === 'very_high') return '#E63946';
  if (level === 'moderate') return '#F5B700';
  if (level === 'low') return '#1FA971';
  return '#9CA3AF'; // Gray for offline
};

export const createGlowingIcon = (office) => {
  const hasMonitoring = office.monitoringAvailable || office.mlActive || (office.cctvFeeds?.length ?? 0) > 0 || (office.rawCameras?.length ?? 0) > 0;
  const isOffline = office.crowdLevel == null && !hasMonitoring;
  const color = getCrowdColor(isOffline ? null : office.crowdLevel || 'low');
  const icon = TYPE_ICONS[office.type || office.category] || '🏛️';
  return L.divIcon({
    className: 'custom-neon-marker',
    html: `
      <div class="relative flex flex-col items-center" style="transform: translate(-10px, -20px);">
        <!-- Pulse Wave (Only if online) -->
        ${!isOffline ? `<div class="absolute w-10 h-10 rounded-full animate-ping opacity-25" style="background-color: ${color}; animation-duration: 3.5s; top: -1px; left: -1px;"></div>` : ''}
        
        <!-- Glowing Hexagon Box -->
        <div class="w-9 h-9 rounded-2xl flex items-center justify-center border border-white/20 shadow-lg text-white" 
             style="background: ${color}${isOffline ? '99' : 'E0'}; ${!isOffline ? `box-shadow: 0 0 12px ${color};` : ''} transition: all 0.3s ease;">
          <span style="font-size: 16px;">${icon}</span>
        </div>
        
        <!-- Wait Label Bubble -->
        <div class="mt-1 px-1.5 py-0.5 rounded-full text-white font-poppins font-bold text-[9px] shadow-md" 
             style="background-color: ${color}; white-space: nowrap; border: 1px solid rgba(255,255,255,0.25);">
          ${isOffline ? 'OFFLINE' : `${office.avgWait ?? 0}m`}
        </div>
      </div>
    `,
    iconSize: [36, 48],
    iconAnchor: [18, 18],
  });
};

export const createUserLocationIcon = () => {
  return L.divIcon({
    className: 'user-location-marker',
    html: `
      <div class="relative">
        <div class="w-4 h-4 rounded-full bg-[#60A5FA] border-2 border-white shadow-lg relative">
          <div class="absolute inset-0 rounded-full bg-[#60A5FA]/40 animate-ping"></div>
        </div>
      </div>
    `
  });
};
