import React from 'react';
import { useMap } from 'react-leaflet';
import { Layers } from 'lucide-react';

export default function MapControls({ mapStyle, onToggleStyle }) {
  const map = useMap();

  return (
    <div className="absolute bottom-4 right-4 z-[400] flex flex-col gap-2">
      {onToggleStyle && (
        <button
          onClick={(e) => {
            e.preventDefault();
            onToggleStyle();
          }}
          className="w-10 h-10 rounded-xl bg-[#0B1F3A] text-white border border-white/10 flex items-center justify-center hover:bg-[#1a3a6b] transition-all shadow-lg group relative"
          aria-label="Toggle Map Style"
        >
          <Layers size={18} />
          <span className="absolute right-full mr-2 bg-black/80 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
            {mapStyle === 'dark' ? 'Real Life Map' : 'Dark Map'}
          </span>
        </button>
      )}
      <button
        onClick={(e) => {
          e.preventDefault();
          map.zoomIn();
        }}
        className="w-10 h-10 rounded-xl bg-[#0B1F3A] text-white border border-white/10 flex items-center justify-center font-bold hover:bg-[#1a3a6b] transition-all shadow-lg"
        aria-label="Zoom In"
      >
        +
      </button>
      <button
        onClick={(e) => {
          e.preventDefault();
          map.zoomOut();
        }}
        className="w-10 h-10 rounded-xl bg-[#0B1F3A] text-white border border-white/10 flex items-center justify-center font-bold hover:bg-[#1a3a6b] transition-all shadow-lg"
        aria-label="Zoom Out"
      >
        -
      </button>
    </div>
  );
}
