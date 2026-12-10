'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { PropertyData, REFERENCE_POINT, SOURCE_LABELS, SOURCE_ICONS, formatPrice } from '@casafinder/shared';
import 'leaflet/dist/leaflet.css';

// Dynamically import Leaflet components to avoid SSR window issues
const MapContainer = dynamic(
  () => import('react-leaflet').then((mod) => mod.MapContainer),
  { ssr: false }
);
const TileLayer = dynamic(
  () => import('react-leaflet').then((mod) => mod.TileLayer),
  { ssr: false }
);
const Marker = dynamic(
  () => import('react-leaflet').then((mod) => mod.Marker),
  { ssr: false }
);
const Popup = dynamic(
  () => import('react-leaflet').then((mod) => mod.Popup),
  { ssr: false }
);
const Circle = dynamic(
  () => import('react-leaflet').then((mod) => mod.Circle),
  { ssr: false }
);

interface PropertyMapProps {
  properties: PropertyData[];
  selectedProperty?: PropertyData | null;
  onSelectProperty?: (prop: PropertyData) => void;
}

export default function PropertyMap({ properties, selectedProperty, onSelectProperty }: PropertyMapProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [leafletReady, setLeafletReady] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    // Fix leaflet marker icons in React Leaflet
    import('leaflet').then((L) => {
      // Default icon fix
      // @ts-ignore
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
      });
      setLeafletReady(true);
    });
  }, []);

  if (!isMounted || !leafletReady) {
    return (
      <div className="w-full h-[600px] bg-slate-100 rounded-xl flex items-center justify-center text-slate-500">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span>Cargando mapa interactivo...</span>
        </div>
      </div>
    );
  }

  // Filter properties that have valid latitude and longitude
  const validProperties = properties.filter((p) => p.latitude && p.longitude);

  return (
    <div className="w-full h-[650px] rounded-xl overflow-hidden shadow-sm border border-slate-200">
      <MapContainer
        center={[REFERENCE_POINT.lat, REFERENCE_POINT.lon]}
        zoom={11}
        scrollWheelZoom={true}
        className="w-full h-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Reference Point: Arroyomolinos */}
        <Circle
          center={[REFERENCE_POINT.lat, REFERENCE_POINT.lon]}
          radius={25000} // 25 km
          pathOptions={{ color: '#2563eb', fillColor: '#3b82f6', fillOpacity: 0.08, dashArray: '6, 6' }}
        />

        {/* Center Marker: Arroyomolinos */}
        <Marker position={[REFERENCE_POINT.lat, REFERENCE_POINT.lon]}>
          <Popup>
            <div className="p-1">
              <div className="font-bold text-blue-700">📍 Arroyomolinos</div>
              <div className="text-xs text-slate-600">Punto de referencia (distancia 0 km)</div>
            </div>
          </Popup>
        </Marker>

        {/* Property Markers */}
        {validProperties.map((prop) => (
          <Marker
            key={prop.id}
            position={[prop.latitude!, prop.longitude!]}
            eventHandlers={{
              click: () => onSelectProperty && onSelectProperty(prop),
            }}
          >
            <Popup>
              <div className="max-w-xs p-1">
                <div className="text-xs font-semibold text-blue-600 flex items-center gap-1 mb-1">
                  <span>{SOURCE_ICONS[prop.source] || '🏠'}</span>
                  <span>{SOURCE_LABELS[prop.source] || prop.source}</span>
                  {prop.town && <span className="text-slate-400">• {prop.town}</span>}
                </div>
                <h4 className="font-bold text-sm text-slate-900 leading-snug mb-1">
                  {prop.title}
                </h4>
                <div className="text-base font-extrabold text-blue-700 mb-2">
                  {formatPrice(prop.price)}
                </div>
                <div className="text-xs text-slate-600 flex flex-wrap gap-2 mb-2">
                  {prop.rooms && <span>🛏️ {prop.rooms} hab.</span>}
                  {prop.size && <span>📐 {prop.size} m²</span>}
                  {prop.distanceToRef != null && <span>📏 {prop.distanceToRef.toFixed(1)} km</span>}
                </div>
                {prop.contact && (
                  <div className="text-xs text-slate-500 mb-2">
                    📞 Contacto: <span className="font-medium text-slate-700">{prop.contact}</span>
                  </div>
                )}
                <div className="flex flex-col gap-1.5 mt-2">
                  <a
                    href={`/propiedad/${prop.id}`}
                    className="block text-center text-xs font-semibold bg-blue-600 text-white py-1.5 px-3 rounded hover:bg-blue-700 transition"
                  >
                    Ver ficha completa 📋
                  </a>
                  <a
                    href={prop.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-center text-xs font-medium text-slate-600 hover:text-blue-600 py-1 transition"
                  >
                    Ver en portal oficial ↗
                  </a>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
