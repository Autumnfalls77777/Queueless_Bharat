import React from 'react';
import { Marker, Popup } from 'react-leaflet';
import { createGlowingIcon } from '@/utils/mapUtils';
import { useMapLayers } from '@/hooks/useMapLayers';

export default function MarkerLayer({ offices, onSelect }) {
  const { isLayerActive } = useMapLayers();

  if (!isLayerActive('markers') || !offices) return null;

  return (
    <>
      {offices.map((office) => {
        const lat = office.lat || office.latitude;
        const lng = office.lng || office.longitude;
        if (!lat || !lng) return null;

        return (
          <Marker
            key={office.id}
            position={[lat, lng]}
            icon={createGlowingIcon(office)}
            eventHandlers={{
              click: () => onSelect(office),
            }}
          >
            <Popup className="futuristic-popup">
              <div className="p-2 font-inter text-xs text-foreground bg-[#0B1F3A] text-white rounded-xl">
                <p className="font-poppins font-bold text-sm text-saffron">{office.name}</p>
                <p className="text-white/60 mt-0.5">{office.address}</p>
                {office.crowdLevel == null ? (
                  <div className="mt-2 text-[10px] font-bold text-gray-400 bg-white/10 px-2 py-1 rounded-full uppercase tracking-wider text-center">
                    Monitoring Offline
                  </div>
                ) : (
                  <div className="flex items-center gap-2 mt-2">
                    <span className="font-semibold text-trust-green">{office.currentQueue} in queue</span>
                    <span className="text-white/40">•</span>
                    <span className="text-saffron">{office.avgWait}m wait</span>
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        );
      })}
    </>
  );
}
