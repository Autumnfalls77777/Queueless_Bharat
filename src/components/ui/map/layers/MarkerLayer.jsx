import React from 'react';
import { Circle, Marker, Popup } from 'react-leaflet';
import { createGlowingIcon, getCrowdColor } from '@/utils/mapUtils';
import { useMapLayers } from '@/hooks/useMapLayers';

// Crowd level → rich color palette
const CROWD_PALETTE = {
  low:       { core: '#00E5A0', mid: '#1FA971', outer: '#0D7A4F', glow: 'rgba(0,229,160,0.18)' },
  moderate:  { core: '#FFD234', mid: '#F5B700', outer: '#B8860B', glow: 'rgba(255,210,52,0.18)' },
  heavy:     { core: '#FF6B6B', mid: '#E63946', outer: '#8B0000', glow: 'rgba(230,57,70,0.18)' },
  very_high: { core: '#FF3366', mid: '#C0002A', outer: '#6B0015', glow: 'rgba(255,51,102,0.18)' },
  offline:   { core: '#94a3b8', mid: '#64748B', outer: '#334155', glow: 'rgba(100,116,139,0.12)' },
};

function getPalette(crowdLevel, showOffline) {
  if (showOffline) return CROWD_PALETTE.offline;
  return CROWD_PALETTE[crowdLevel] || CROWD_PALETTE.low;
}

// Multi-ring heatmap: 3 concentric circles for depth
const HeatRings = React.memo(function HeatRings({ lat, lng, palette, showOffline }) {
  // Outer glow ring (large, very faint)
  const outerRadius   = showOffline ? 240 : 320;
  const midRadius     = showOffline ? 160 : 210;
  const innerRadius   = showOffline ? 90  : 130;

  const outerOptions = React.useMemo(() => ({
    color: palette.outer,
    fillColor: palette.outer,
    fillOpacity: showOffline ? 0.04 : 0.06,
    opacity: showOffline ? 0.1 : 0.15,
    weight: 0,
  }), [palette, showOffline]);

  const midOptions = React.useMemo(() => ({
    color: palette.mid,
    fillColor: palette.mid,
    fillOpacity: showOffline ? 0.08 : 0.14,
    opacity: showOffline ? 0.18 : 0.3,
    weight: 0,
  }), [palette, showOffline]);

  const innerOptions = React.useMemo(() => ({
    color: palette.core,
    fillColor: palette.core,
    fillOpacity: showOffline ? 0.14 : 0.26,
    opacity: showOffline ? 0.3 : 0.55,
    weight: showOffline ? 1 : 1.5,
    dashArray: showOffline ? '4 4' : undefined,
  }), [palette, showOffline]);

  const center = [lat, lng];

  return (
    <>
      {/* Outer ambient glow */}
      <Circle center={center} radius={outerRadius} pathOptions={outerOptions} />
      {/* Mid gradient ring */}
      <Circle center={center} radius={midRadius} pathOptions={midOptions} />
      {/* Inner hot-core */}
      <Circle center={center} radius={innerRadius} pathOptions={innerOptions} />
    </>
  );
});

const OfficeMarker = React.memo(function OfficeMarker({ office, onSelect }) {
  const lat = office.lat || office.latitude;
  const lng = office.lng || office.longitude;
  if (!lat || !lng) return null;

  const hasMonitoring = office.monitoringAvailable || office.mlActive || (office.cctvFeeds?.length ?? 0) > 0 || (office.rawCameras?.length ?? 0) > 0;
  const showOffline = office.crowdLevel == null && !hasMonitoring;
  const effectiveLevel = showOffline ? 'offline' : office.crowdLevel || 'low';
  const palette = getPalette(effectiveLevel, showOffline);

  const icon = React.useMemo(() => createGlowingIcon(office), [
    office.id, 
    office.type, 
    office.category, 
    office.crowdLevel, 
    office.monitoringAvailable, 
    office.avgWait
  ]);

  const eventHandlers = React.useMemo(() => ({
    click: () => onSelect(office),
  }), [office, onSelect]);

  return (
    <>
      <HeatRings lat={lat} lng={lng} palette={palette} showOffline={showOffline} />
      <Marker
        position={[lat, lng]}
        icon={icon}
        eventHandlers={eventHandlers}
      >
        <Popup className="futuristic-popup">
          <div className="p-2 font-inter text-xs text-foreground bg-[#0B1F3A] text-white rounded-xl">
            <p className="font-poppins font-bold text-sm text-saffron">{office.name}</p>
            <p className="text-white/60 mt-0.5">{office.address}</p>
            {showOffline ? (
              <div className="mt-2 text-[10px] font-bold text-gray-400 bg-white/10 px-2 py-1 rounded-full uppercase tracking-wider text-center">
                Monitoring Offline
              </div>
            ) : (
              <div className="flex items-center gap-2 mt-2">
                <span className="font-semibold" style={{ color: palette.core }}>{office.currentQueue ?? 0} in queue</span>
                <span className="text-white/40">•</span>
                <span className="text-saffron">{office.avgWait ?? 0}m wait</span>
              </div>
            )}
          </div>
        </Popup>
      </Marker>
    </>
  );
});

export default function MarkerLayer({ offices, onSelect }) {
  const { isLayerActive } = useMapLayers();

  if (!isLayerActive('markers') || !offices) return null;

  return (
    <>
      {offices.map((office) => (
        <OfficeMarker key={office.id} office={office} onSelect={onSelect} />
      ))}
    </>
  );
}
