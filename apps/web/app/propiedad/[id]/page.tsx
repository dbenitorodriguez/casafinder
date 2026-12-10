'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import FavoriteButton from '../../components/FavoriteButton';
import {
  PropertyData,
  SOURCE_LABELS,
  SOURCE_ICONS,
  CIRCUMSTANCE_INFO,
  detectPropertyCircumstances,
  formatPrice,
  formatDistance,
  formatSize,
  formatDate,
} from '@casafinder/shared';
import {
  ArrowLeft,
  ExternalLink,
  MapPin,
  Bed,
  Bath,
  Maximize2,
  Calendar,
  Building,
  Phone,
  Tag,
  FileText,
  Clock,
  Sparkles,
  Share2,
} from 'lucide-react';

export default function PropiedadDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [property, setProperty] = useState<PropertyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  useEffect(() => {
    if (!id) return;

    async function loadProperty() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`/api/properties/${id}`);
        if (!res.ok) {
          throw new Error('No se pudo encontrar la información de esta propiedad');
        }
        const data = await res.json();
        setProperty(data.property);
      } catch (err: any) {
        setError(err?.message || 'Error al cargar la propiedad');
      } finally {
        setLoading(false);
      }
    }

    loadProperty();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-5xl w-full mx-auto p-12 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-slate-500 font-medium text-sm">Cargando detalles del inmueble...</span>
        </div>
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="max-w-2xl w-full mx-auto p-12 text-center">
        <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm space-y-4">
          <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
            !
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Propiedad no encontrada</h2>
          <p className="text-slate-500 text-sm">
            El inmueble que buscas no está disponible o ha sido retirado.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 bg-blue-600 text-white font-medium px-5 py-2.5 rounded-lg hover:bg-blue-700 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al listado principal</span>
          </Link>
        </div>
      </div>
    );
  }

  const images = property.imageUrls && property.imageUrls.length > 0
    ? property.imageUrls
    : ['https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80'];

  const sourceIcon = SOURCE_ICONS[property.source] || '🏠';
  const sourceLabel = SOURCE_LABELS[property.source] || property.source;

  return (
    <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Navigation Breadcrumb & Back */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-600 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al buscador de casas</span>
          </Link>

          <div className="flex items-center gap-3">
            <FavoriteButton propertyId={property.id} />
          </div>
        </div>

        {/* Header Summary Card */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-3 py-1 bg-blue-50 text-blue-700 rounded-full border border-blue-200 flex items-center gap-1.5">
                <span>{sourceIcon}</span>
                <span>{sourceLabel}</span>
              </span>
              <span className="text-xs font-semibold px-3 py-1 bg-slate-100 text-slate-700 rounded-full">
                {property.propertyType}
              </span>
              {property.bankDiscount && (
                <span className="text-xs font-bold px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200">
                  Descuento banco -{property.bankDiscount}%
                </span>
              )}
            </div>

            <div className="text-right">
              <div className="text-3xl sm:text-4xl font-extrabold text-blue-600">
                {formatPrice(property.price)}
              </div>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
            {property.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
            <div className="flex items-center gap-1.5 font-medium text-slate-900">
              <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
              <span>{property.town}</span>
              {property.province && property.province !== property.town && (
                <span className="text-slate-400">({property.province})</span>
              )}
            </div>

            {property.distanceToRef != null && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-100">
                <Sparkles className="w-3.5 h-3.5" />
                A {formatDistance(property.distanceToRef)} de Arroyomolinos
              </span>
            )}
          </div>

          {(() => {
            const circs = detectPropertyCircumstances(property);
            if (circs.length === 0) return null;
            return (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 space-y-2">
                <p className="text-xs font-bold text-amber-900">
                  ⚠️ Condiciones especiales de acceso o compra detectadas:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {circs.map((c) => {
                    const info = CIRCUMSTANCE_INFO[c];
                    if (!info) return null;
                    return (
                      <span
                        key={c}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${info.badgeClass}`}
                      >
                        <span>{info.icon}</span>
                        <span>{info.label}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Gallery & Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column (2 cols): Photos and Description */}
          <div className="lg:col-span-2 space-y-6">
            {/* Main Picture */}
            <div className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
              <div className="relative aspect-video w-full bg-slate-900">
                <img
                  src={images[activeImageIndex]}
                  alt={property.title}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Thumbnails if multiple */}
              {images.length > 1 && (
                <div className="flex gap-2 p-3 overflow-x-auto bg-slate-50 border-t border-slate-100">
                  {images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImageIndex(idx)}
                      className={`relative w-20 h-14 rounded-lg overflow-hidden shrink-0 border-2 transition ${
                        activeImageIndex === idx ? 'border-blue-600 scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Property Key Features Bar */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Características principales</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
                    <Bed className="w-4 h-4 text-blue-600" />
                    <span>Dormitorios</span>
                  </div>
                  <div className="text-lg font-bold text-slate-900">
                    {property.rooms ?? '-'}
                  </div>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
                    <Bath className="w-4 h-4 text-blue-600" />
                    <span>Baños</span>
                  </div>
                  <div className="text-lg font-bold text-slate-900">
                    {property.bathrooms ?? '-'}
                  </div>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
                    <Maximize2 className="w-4 h-4 text-blue-600" />
                    <span>Superficie</span>
                  </div>
                  <div className="text-lg font-bold text-slate-900">
                    {property.size ? formatSize(property.size) : '-'}
                  </div>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
                    <Building className="w-4 h-4 text-blue-600" />
                    <span>Parcela</span>
                  </div>
                  <div className="text-lg font-bold text-slate-900">
                    {property.plotSize ? formatSize(property.plotSize) : '-'}
                  </div>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
              <h2 className="text-lg font-bold text-slate-900">Descripción del inmueble</h2>
              <p className="text-slate-600 leading-relaxed text-sm whitespace-pre-line">
                {property.description || 'No hay descripción detallada disponible para esta propiedad en este momento.'}
              </p>
            </div>
          </div>

          {/* Right Column (1 col): Actions, Contact & External Link */}
          <div className="space-y-6">
            {/* Primary Action Card */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5 sticky top-20">
              <div>
                <span className="text-xs text-slate-400 uppercase font-semibold tracking-wider">
                  Precio de venta
                </span>
                <div className="text-3xl font-black text-blue-600">
                  {formatPrice(property.price)}
                </div>
                {property.size && (
                  <span className="text-xs text-slate-500">
                    {Math.round(property.price / property.size).toLocaleString('es-ES')} €/m²
                  </span>
                )}
              </div>

              {/* Direct Link to original portal announcement */}
              <div className="space-y-2">
                <a
                  href={property.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-xl text-sm transition shadow-sm"
                >
                  <span>Ver anuncio en {sourceLabel}</span>
                  <ExternalLink className="w-4 h-4" />
                </a>

                <p className="text-[11px] text-slate-400 text-center">
                  Se abrirá en una nueva pestaña directamente en el portal oficial.
                </p>
              </div>

              {/* Contact Information */}
              {property.contact && (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Phone className="w-3.5 h-3.5 text-blue-600" />
                    <span>Contacto de venta:</span>
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {property.contact}
                  </div>
                </div>
              )}

              {/* Extra technical details */}
              <div className="border-t border-slate-100 pt-4 space-y-2.5 text-xs text-slate-600">
                {property.cadastralRef && (
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-slate-400">Ref. Catastral:</span>
                    <a
                      href={`https://www1.sedecatastro.gob.es/CYCACTecnico/OVCBusqueda.aspx`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono font-medium text-blue-600 hover:underline break-all text-right"
                      title="Consultar en Sede del Catastro"
                    >
                      {property.cadastralRef} ↗
                    </a>
                  </div>
                )}

                {property.yearBuilt && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Año de construcción:</span>
                    <span className="font-semibold text-slate-800">{property.yearBuilt}</span>
                  </div>
                )}

                {property.auctionEndDate && (
                  <div className="flex items-center justify-between bg-amber-50 p-2 rounded-lg text-amber-800 border border-amber-200">
                    <span className="flex items-center gap-1 font-semibold">
                      <Clock className="w-3.5 h-3.5" /> Fin subasta:
                    </span>
                    <span className="font-bold">{formatDate(property.auctionEndDate)}</span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Distancia a Arroyomolinos:</span>
                  <span className="font-semibold text-slate-800">
                    {property.distanceToRef != null ? formatDistance(property.distanceToRef) : '-'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
  );
}
