import React, { createContext, useState, useContext } from 'react';

const MapLayerContext = createContext(null);

export function MapLayerProvider({ children }) {
  const [activeLayers, setActiveLayers] = useState({
    markers: true,
    userLocation: true,
    // Future layers can be added here
    // heatmaps: false,
    // cctv: false,
    // aiZones: false
  });

  const toggleLayer = (layerId) => {
    setActiveLayers(prev => ({
      ...prev,
      [layerId]: !prev[layerId]
    }));
  };

  const setLayer = (layerId, state) => {
    setActiveLayers(prev => ({
      ...prev,
      [layerId]: state
    }));
  };

  return (
    <MapLayerContext.Provider value={{ activeLayers, toggleLayer, setLayer }}>
      {children}
    </MapLayerContext.Provider>
  );
}

export function useMapLayerContext() {
  const context = useContext(MapLayerContext);
  if (!context) {
    throw new Error('useMapLayerContext must be used within a MapLayerProvider');
  }
  return context;
}
