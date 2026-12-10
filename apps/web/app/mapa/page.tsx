'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import PropertyMap from '../components/PropertyMap';
import {
  PropertyData,
  formatPrice,
  SOURCE_ICONS,
  SOURCE_LABELS,
  CIRCUMSTANCE_INFO,
  detectPropertyCircumstances,
} from '@casafinder/shared';
import { MapPin, Navigation, ExternalLink, Filter } from 'lucide-react';

export default function MapaPage() {
  const [properties, setProperties] = useState<PropertyData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProperty, setSelectedProperty] = useState<PropertyData | null>(null);
  const [selectedTown, setSelectedTown] = useState<string>('ALL');

  useEffect(() => {
    async function fetchProperties() {
      try {
        setLoading(true);
        const res = await fetch('/api/properties?pageSize=500&maxPrice=none');
        if (res.ok) {
          const data = await res.json();
          setProperties(data.properties || []);
        }
      } catch (err) {
        console.error('Error al cargar propiedades para el mapa:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchProperties();
  }, []);

  const towns = Array.from(new Set(properties.map((p) => p.town).filter(Boolean))).sort();

  const filteredProperties = selectedTown === 'ALL'
    ? properties
    : properties.filter((p) => p.town === selectedTown);

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center space-x-2">
              <MapPin className="w-7 h-7 text-blue-600" />
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Mapa de Inmuebles
              </h1>
            </div>
            <p className="text-slate-600 text-sm mt-1">
              Visualización geográfica de oportunidades en el radio de cobertura respecto a Arroyomolinos y Getafe.
            </p>
          </div>

          {/* Quick Town Filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={selectedTown}
              onChange={(e) => setSelectedTown(e.target.value)}
              className="text-sm bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Todas las poblaciones ({properties.length})</option>
              {towns.map((t) => (
                <option key={t} value={t}>
                  {t} ({properties.filter((p) => p.town === t).length})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Map and Detail layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Map area (3 cols on large screen) */}
          <div className="lg:col-span-3">
            <PropertyMap
              properties={filteredProperties}
              selectedProperty={selectedProperty}
              onSelectProperty={(prop) => setSelectedProperty(prop)}
            />
          </div>

          {/* Sidebar with property summary or selected details */}
          <div className="lg:col-span-1 space-y-4">
            {selectedProperty ? (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 sticky top-20">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full">
                    {SOURCE_ICONS[selectedProperty.source] || '🏠'} {SOURCE_LABELS[selectedProperty.source]}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">
                    {selectedProperty.town}
                  </span>
                </div>

                <h3 className="font-bold text-slate-900 text-base leading-snug mb-2">
                  {selectedProperty.title}
                </h3>

                <div className="text-2xl font-black text-blue-600 mb-3">
                  {formatPrice(selectedProperty.price)}
                </div>

                {(() => {
                  const circs = detectPropertyCircumstances(selectedProperty);
                  if (circs.length === 0) return null;
                  return (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {circs.map((c) => {
                        const info = CIRCUMSTANCE_INFO[c];
                        if (!info) return null;
                        return (
                          <span
                            key={c}
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${info.badgeClass}`}
                          >
                            <span>{info.icon}</span>
                            <span>{info.shortLabel}</span>
                          </span>
                        );
                      })}
                    </div>
                  );
                })()}

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 mb-4 bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <div>
                    <span className="text-slate-400 block">Habitaciones:</span>
                    <span className="font-semibold text-slate-800">{selectedProperty.rooms ?? '-'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Superficie:</span>
                    <span className="font-semibold text-slate-800">{selectedProperty.size ? `${selectedProperty.size} m²` : '-'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Distancia:</span>
                    <span className="font-semibold text-slate-800">
                      {selectedProperty.distanceToRef != null ? `${selectedProperty.distanceToRef.toFixed(1)} km` : '-'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Tipo:</span>
                    <span className="font-semibold text-slate-800">{selectedProperty.propertyType}</span>
                  </div>
                </div>

                {selectedProperty.contact && (
                  <div className="text-xs text-slate-600 mb-4">
                    <span className="text-slate-400 block">Contacto:</span>
                    <span className="font-medium text-slate-900">{selectedProperty.contact}</span>
                  </div>
                )}

                <div className="space-y-2">
                  <a
                    href={selectedProperty.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg text-sm transition shadow-sm"
                  >
                    <span>Ver oferta en {SOURCE_LABELS[selectedProperty.source] || selectedProperty.source}</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>

                  <Link
                    href={`/propiedad/${selectedProperty.id}`}
                    className="w-full flex items-center justify-center gap-1.5 text-slate-600 hover:text-blue-600 font-medium py-1.5 px-3 rounded-lg text-xs transition border border-slate-200"
                  >
                    <span>Ficha interna completa</span>
                  </Link>
                </div>

                <button
                  onClick={() => setSelectedProperty(null)}
                  className="w-full mt-2 text-center text-xs text-slate-400 hover:text-slate-600 py-1"
                >
                  Cerrar detalle
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                <h3 className="font-bold text-slate-800 mb-2">Explorador de Mapa</h3>
                <p className="text-xs text-slate-500 leading-relaxed mb-4">
                  Haz clic en cualquiera de los marcadores del mapa para ver los datos completos del inmueble, precio, contacto y enlace directo.
                </p>
                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <div className="text-xs text-slate-600 flex items-center justify-between">
                    <span>Inmuebles en mapa:</span>
                    <span className="font-bold text-slate-900">{filteredProperties.length}</span>
                  </div>
                  <div className="text-xs text-slate-600 flex items-center justify-between">
                    <span>Centros de referencia:</span>
                    <span className="font-bold text-blue-600">Arroyomolinos / Getafe</span>
                  </div>
                  <div className="text-xs text-slate-600 flex items-center justify-between">
                    <span>Radio de cobertura:</span>
                    <span className="font-bold text-slate-900">25 km</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
  );
}
