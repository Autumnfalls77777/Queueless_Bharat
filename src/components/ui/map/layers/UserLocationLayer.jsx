import React from 'react';
import { Marker } from 'react-leaflet';
import { createUserLocationIcon } from '@/utils/mapUtils';
import { useMapLayers } from '@/hooks/useMapLayers';

export default function UserLocationLayer({ location }) {
  const { isLayerActive } = useMapLayers();

  if (!isLayerActive('userLocation') || !location) return null;

  return (
    <Marker
      position={location}
      icon={createUserLocationIcon()}
    />
  );
}
