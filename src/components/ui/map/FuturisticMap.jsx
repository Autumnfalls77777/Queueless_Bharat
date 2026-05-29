import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import MarkerLayer from './layers/MarkerLayer';
import UserLocationLayer from './layers/UserLocationLayer';
import MapControls from './MapControls';

function MapEventHandler({ onBoundsChange, onMapClick, onMapDblClick }) {
  const map = useMapEvents({
    moveend: () => {
      onBoundsChange && onBoundsChange(map.getBounds());
    },
    zoomend: () => {
      onBoundsChange && onBoundsChange(map.getBounds());
    },
    click: (e) => {
      onMapClick && onMapClick(e);
    },
    dblclick: (e) => {
      onMapDblClick && onMapDblClick(e);
    }
  });

  useEffect(() => {
    if (map && onBoundsChange) {
      onBoundsChange(map.getBounds());
    }
  }, [map, onBoundsChange]);

  return null;
}

function ChangeMapView({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.setView(center, zoom, { animate: true, duration: 1.2 });
    }
  }, [center, zoom, map]);
  return null;
}

export default function FuturisticMap({ offices, onSelect, center = [20.5937, 78.9629], zoom = 5, userLocation, onMapInit, onBoundsChange, onMapClick, onMapDblClick }) {
  const mapRef = useRef(null);
  const [mapStyle, setMapStyle] = useState('standard');

  useEffect(() => {
    if (onMapInit && mapRef.current) {
      onMapInit(mapRef.current);
    }
  }, [onMapInit]);

  const tileUrl = mapStyle === 'dark' 
    ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
    : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
    
  const attribution = mapStyle === 'dark'
    ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
    : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

  return (
    <div className="w-full h-full min-h-[inherit] relative" style={{ background: mapStyle === 'dark' ? '#071020' : '#E5E3DF' }}>
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ width: '100%', height: '100%' }}
        zoomControl={false}
        scrollWheelZoom={true}
        doubleClickZoom={false}
        ref={mapRef}
      >
        <TileLayer
          url={tileUrl}
          attribution={attribution}
        />
        
        <ChangeMapView center={center} zoom={zoom} />
        <MapEventHandler onBoundsChange={onBoundsChange} onMapClick={onMapClick} onMapDblClick={onMapDblClick} />
        
        {/* Modular Layers */}
        <UserLocationLayer location={userLocation} />
        <MarkerLayer offices={offices} onSelect={onSelect} />
        
        <MapControls 
          mapStyle={mapStyle} 
          onToggleStyle={() => setMapStyle(prev => prev === 'dark' ? 'standard' : 'dark')} 
        />
      </MapContainer>
    </div>
  );
}
