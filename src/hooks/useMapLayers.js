import { useMapLayerContext } from '@/context/MapLayerContext';

export function useMapLayers() {
  const { activeLayers, toggleLayer, setLayer } = useMapLayerContext();

  return {
    isLayerActive: (layerId) => !!activeLayers[layerId],
    toggleLayer,
    setLayer,
    activeLayers
  };
}
