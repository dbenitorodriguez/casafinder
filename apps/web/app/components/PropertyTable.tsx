'use client';

import React, { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import {
  PropertyData,
  SearchResult,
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
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Building2,
  Phone,
  X,
  MapPin,
  Bed,
  Bath,
  Maximize2,
  Sparkles,
} from 'lucide-react';
import FavoriteButton from './FavoriteButton';
import { cn } from '@/lib/cn';

interface PropertyWithFavorites extends PropertyData {
  favorites?: Array<{ level: string }>;
}

interface PropertyTableProps {
  initialFavoriteOnly?: boolean;
  filterFavoriteLevel?: string;
}

export default function PropertyTable({ initialFavoriteOnly, filterFavoriteLevel }: PropertyTableProps = {}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const [data, setData] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProperty, setSelectedProperty] = useState<PropertyData | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);

  const currentPage = Number(searchParams.get('page') || '1');
  const sortBy = searchParams.get('sortBy') || 'distance';
  const sortOrder = searchParams.get('sortOrder') || 'asc';

  useEffect(() => {
    let isSubscribed = true;
    setLoading(true);
    setError(null);

    const fetchProperties = async () => {
      try {
        const params = new URLSearchParams(searchParams.toString());
        if (initialFavoriteOnly) {
          params.set('favoriteOnly', 'true');
        }
        if (filterFavoriteLevel) {
          params.set('favoriteLevel', filterFavoriteLevel);
        }
        const query = params.toString();
        const res = await fetch(`/api/properties${query ? `?${query}` : ''}`, {
          cache: 'no-store',
        });

        if (!res.ok) {
          throw new Error('Error al cargar propiedades del servidor');
        }

        const json = await res.json();
        if (isSubscribed) {
          setData(json);
        }
      } catch (err: unknown) {
        if (isSubscribed) {
          console.error(err);
          setError(err instanceof Error ? err.message : 'Error inesperado');
        }
      } finally {
        if (isSubscribed) {
          setLoading(false);
        }
      }
    };

    fetchProperties();

    return () => {
      isSubscribed = false;
    };
  }, [searchParams, filterFavoriteLevel, initialFavoriteOnly]);

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', newPage.toString());
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const handleSort = (field: 'distance' | 'distanceGetafe' | 'price' | 'firstSeenAt') => {
    const params = new URLSearchParams(searchParams.toString());
    if (sortBy === field) {
      params.set('sortOrder', sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      params.set('sortBy', field);
      params.set('sortOrder', 'asc');
    }
    params.delete('page');
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const properties = (data?.properties as PropertyWithFavorites[]) || [];
  const total = data?.total || 0;
  const pageSize = data?.pageSize || 25;
  const totalPages = data?.totalPages || 1;

  const startItem = total === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, total);

  const renderSortIcon = (field: 'distance' | 'distanceGetafe' | 'price') => {
    if (sortBy !== field) {
      return <ArrowUpDown className="ml-1 h-3.5 w-3.5 text-muted-foreground/60 inline" />;
    }
    return sortOrder === 'asc' ? (
      <ArrowUp className="ml-1 h-3.5 w-3.5 text-primary inline" />
    ) : (
      <ArrowDown className="ml-1 h-3.5 w-3.5 text-primary inline" />
    );
  };

  return (
    <div className="space-y-4">
      {/* Top summary & status bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm text-muted-foreground">
        <div>
          {loading ? (
            <span>Cargando propiedades...</span>
          ) : (
            <span>
              Mostrando <strong className="text-foreground">{startItem}</strong> a{' '}
              <strong className="text-foreground">{endItem}</strong> de{' '}
              <strong className="text-foreground">{total}</strong> propiedades
            </span>
          )}
        </div>
        <div className="text-xs sm:text-sm">
          Referencias: <strong>Arroyomolinos</strong> y <strong>Getafe</strong> (distancias en km)
        </div>
      </div>

      {/* Main Table Container */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/60 text-xs font-semibold text-foreground uppercase tracking-wider border-b border-border">
              <tr>
                <th scope="col" className="px-4 py-3.5 min-w-[220px]">
                  Título
                </th>
                <th scope="col" className="px-4 py-3.5 min-w-[130px]">
                  Población
                </th>
                <th scope="col" className="px-4 py-3.5 min-w-[130px]">
                  Contacto
                </th>
                <th
                  scope="col"
                  onClick={() => handleSort('price')}
                  className="px-4 py-3.5 min-w-[110px] cursor-pointer select-none hover:bg-muted"
                >
                  <div className="flex items-center">
                    <span>Precio</span>
                    {renderSortIcon('price')}
                  </div>
                </th>
                <th scope="col" className="px-3 py-3.5 text-center min-w-[70px]">
                  Habs.
                </th>
                <th scope="col" className="px-3 py-3.5 text-center min-w-[90px]">
                  Tamaño
                </th>
                <th scope="col" className="px-3 py-3.5 text-center min-w-[60px]">
                  Enlace
                </th>
                <th scope="col" className="px-4 py-3.5 min-w-[120px]">
                  Fuente
                </th>
                <th
                  scope="col"
                  onClick={() => handleSort('distance')}
                  className="px-3 py-3.5 min-w-[125px] cursor-pointer select-none hover:bg-muted"
                  title="Ordenar por proximidad a Arroyomolinos"
                >
                  <div className="flex items-center gap-1">
                    <span>Dist. Arroyo</span>
                    {renderSortIcon('distance')}
                  </div>
                </th>
                <th
                  scope="col"
                  onClick={() => handleSort('distanceGetafe')}
                  className="px-3 py-3.5 min-w-[120px] cursor-pointer select-none hover:bg-muted"
                  title="Ordenar por proximidad a Getafe"
                >
                  <div className="flex items-center gap-1">
                    <span>Dist. Getafe</span>
                    {renderSortIcon('distanceGetafe')}
                  </div>
                </th>
                <th scope="col" className="px-4 py-3.5 text-center min-w-[120px]">
                  Favorito
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                // Skeletons
                Array.from({ length: 8 }).map((_, idx) => (
                  <tr key={`skeleton-${idx}`} className="animate-pulse">
                    <td className="px-4 py-4">
                      <div className="h-4 w-48 rounded bg-muted"></div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 w-24 rounded bg-muted"></div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 w-20 rounded bg-muted"></div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 w-20 rounded bg-muted"></div>
                    </td>
                    <td className="px-3 py-4 text-center">
                      <div className="mx-auto h-4 w-8 rounded bg-muted"></div>
                    </td>
                    <td className="px-3 py-4 text-center">
                      <div className="mx-auto h-4 w-12 rounded bg-muted"></div>
                    </td>
                    <td className="px-3 py-4 text-center">
                      <div className="mx-auto h-4 w-6 rounded bg-muted"></div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 w-24 rounded bg-muted"></div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 w-16 rounded bg-muted"></div>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <div className="mx-auto h-7 w-24 rounded bg-muted"></div>
                    </td>
                  </tr>
                ))
              ) : error ? (
                <tr>
                  <td colSpan={11} className="px-6 py-12 text-center text-destructive">
                    <p className="font-semibold">{error}</p>
                    <button
                      onClick={() => handlePageChange(currentPage)}
                      className="mt-3 text-sm text-primary underline"
                    >
                      Reintentar búsqueda
                    </button>
                  </td>
                </tr>
              ) : properties.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-6 py-16 text-center">
                    <Building2 className="mx-auto h-12 w-12 text-muted-foreground/50" />
                    <h3 className="mt-3 text-base font-semibold text-foreground">
                      No se encontraron propiedades
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      No hay viviendas que coincidan con los filtros seleccionados. Intenta ampliar el rango de precio o cambiar de poblaciones.
                    </p>
                  </td>
                </tr>
              ) : (
                properties.map((prop) => {
                  const initialFav = prop.favorites?.[0]?.level || null;
                  const sourceIcon = SOURCE_ICONS[prop.source] || '🏠';
                  const sourceLabel = SOURCE_LABELS[prop.source] || prop.source;
                  const circumstances = detectPropertyCircumstances(prop);

                  return (
                    <tr
                      key={prop.id}
                      className="transition-colors hover:bg-muted/40"
                    >
                      {/* Título: Enlace directo al anuncio original en la fuente */}
                      <td className="px-4 py-3.5 font-medium text-foreground">
                        <div className="flex flex-col gap-1">
                          <a
                            href={prop.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-left line-clamp-2 font-semibold text-foreground hover:text-blue-600 hover:underline transition-colors inline-flex items-center gap-1.5 group"
                            title={`Abrir anuncio original en ${sourceLabel} (pestaña nueva)`}
                          >
                            <span className="group-hover:text-blue-600">{prop.title}</span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-blue-600 opacity-60 group-hover:opacity-100" />
                          </a>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {prop.propertyType && (
                              <span className="text-[11px] text-muted-foreground font-normal">
                                {prop.propertyType}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedProperty(prop);
                                setActiveImageIndex(0);
                              }}
                              className="text-[11px] text-slate-500 hover:text-blue-600 hover:underline font-medium cursor-pointer"
                              title="Previsualizar fotos y detalles en ventana flotante"
                            >
                              [Ver ficha]
                            </button>
                            {circumstances.map((circ) => {
                              const info = CIRCUMSTANCE_INFO[circ];
                              if (!info) return null;
                              return (
                                <span
                                  key={circ}
                                  className={cn(
                                    'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                                    info.badgeClass
                                  )}
                                  title={info.label}
                                >
                                  <span>{info.icon}</span>
                                  <span>{info.shortLabel}</span>
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </td>

                      {/* Población */}
                      <td className="px-4 py-3.5 text-foreground whitespace-nowrap">
                        <span className="font-medium">{prop.town}</span>
                        {prop.province && prop.province !== prop.town && (
                          <span className="block text-[11px] text-muted-foreground">
                            {prop.province}
                          </span>
                        )}
                      </td>

                      {/* Contacto */}
                      <td className="px-4 py-3.5 text-muted-foreground whitespace-nowrap text-xs">
                        {prop.contact ? (
                          <div className="flex items-center gap-1.5" title={prop.contact}>
                            <Phone className="h-3.5 w-3.5 text-primary shrink-0" />
                            <span className="truncate max-w-[120px]">{prop.contact}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground/60">-</span>
                        )}
                      </td>

                      {/* Precio */}
                      <td className="px-4 py-3.5 whitespace-nowrap font-bold text-foreground">
                        {formatPrice(prop.price)}
                      </td>

                      {/* Habitaciones */}
                      <td className="px-3 py-3.5 text-center whitespace-nowrap text-foreground">
                        {prop.rooms != null ? (
                          <span>{prop.rooms}</span>
                        ) : (
                          <span className="text-muted-foreground/60">-</span>
                        )}
                      </td>

                      {/* Tamaño */}
                      <td className="px-3 py-3.5 text-center whitespace-nowrap text-foreground text-xs">
                        {prop.size != null ? (
                          <span>{formatSize(prop.size)}</span>
                        ) : (
                          <span className="text-muted-foreground/60">-</span>
                        )}
                      </td>

                      {/* Enlace */}
                      <td className="px-3 py-3.5 text-center whitespace-nowrap">
                        <a
                          href={prop.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center rounded p-1.5 text-primary hover:bg-primary/10 transition-colors"
                          title="Abrir anuncio oficial en nueva pestaña"
                        >
                          <ExternalLink className="h-4 w-4" />
                          <span className="sr-only">Ver anuncio</span>
                        </a>
                      </td>

                      {/* Fuente */}
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs text-foreground">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm">{sourceIcon}</span>
                          <span className="truncate font-medium">{sourceLabel}</span>
                        </div>
                      </td>

                      {/* Distancia Arroyomolinos */}
                      <td className="px-3 py-3.5 whitespace-nowrap text-xs text-foreground">
                        {prop.distanceToRef != null ? (
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {formatDistance(prop.distanceToRef)}
                          </span>
                        ) : (
                          <span className="text-muted-foreground/60">-</span>
                        )}
                      </td>

                      {/* Distancia Getafe */}
                      <td className="px-3 py-3.5 whitespace-nowrap text-xs text-foreground">
                        {prop.distanceToGetafe != null ? (
                          <span className="font-semibold text-blue-600 dark:text-blue-400">
                            {formatDistance(prop.distanceToGetafe)}
                          </span>
                        ) : (
                          <span className="text-muted-foreground/60">-</span>
                        )}
                      </td>

                      {/* Favorito */}
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <FavoriteButton
                          propertyId={prop.id}
                          initialLevel={initialFav}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {!loading && totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border px-4 py-3 bg-muted/20">
            <div className="text-xs text-muted-foreground">
              Página <strong className="text-foreground">{currentPage}</strong> de{' '}
              <strong className="text-foreground">{totalPages}</strong>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage <= 1 || isPending}
                className="inline-flex items-center gap-1 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50 transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Anterior</span>
              </button>
              <button
                type="button"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage >= totalPages || isPending}
                className="inline-flex items-center gap-1 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50 transition-colors"
              >
                <span>Siguiente</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal de Detalle de Inmueble */}
      {selectedProperty && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setSelectedProperty(null)}
        >
          <div
            className="relative w-full max-w-3xl max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full border border-blue-200 flex items-center gap-1">
                  <span>{SOURCE_ICONS[selectedProperty.source] || '🏠'}</span>
                  <span>{SOURCE_LABELS[selectedProperty.source] || selectedProperty.source}</span>
                </span>
                <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full">
                  {selectedProperty.propertyType}
                </span>
                {selectedProperty.bankDiscount && (
                  <span className="text-xs font-bold px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200">
                    Descuento banco -{selectedProperty.bankDiscount}%
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedProperty(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition"
                aria-label="Cerrar ficha"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content - Scrollable */}
            <div className="overflow-y-auto flex-1 p-6 space-y-6">
              {/* Photos Preview */}
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-900 aspect-video relative">
                <img
                  src={
                    selectedProperty.imageUrls?.[activeImageIndex] ||
                    'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80'
                  }
                  alt={selectedProperty.title}
                  className="w-full h-full object-cover"
                />
                {selectedProperty.imageUrls && selectedProperty.imageUrls.length > 1 && (
                  <div className="absolute bottom-3 left-3 right-3 flex gap-2 overflow-x-auto p-1 bg-black/40 backdrop-blur-md rounded-lg">
                    {selectedProperty.imageUrls.map((img, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveImageIndex(idx)}
                        className={`w-14 h-10 rounded overflow-hidden border-2 transition shrink-0 ${
                          activeImageIndex === idx ? 'border-blue-500 scale-105' : 'border-transparent opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img src={img} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Title and Price */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                    {selectedProperty.title}
                  </h2>
                  <div className="flex items-center gap-2 text-sm text-slate-600 mt-1">
                    <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="font-medium text-slate-900">{selectedProperty.town}</span>
                    {selectedProperty.province && (
                      <span className="text-slate-400">({selectedProperty.province})</span>
                    )}
                    {selectedProperty.address && (
                      <span className="text-slate-400">• {selectedProperty.address}</span>
                    )}
                  </div>
                </div>
                <div className="text-right sm:self-start">
                  <div className="text-2xl sm:text-3xl font-extrabold text-blue-600">
                    {formatPrice(selectedProperty.price)}
                  </div>
                  {selectedProperty.size && (
                    <span className="text-xs text-slate-500">
                      {Math.round(selectedProperty.price / selectedProperty.size).toLocaleString('es-ES')} €/m²
                    </span>
                  )}
                </div>
              </div>

              {/* Distance Badges */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {selectedProperty.distanceToRef != null && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center justify-between text-emerald-800 text-xs">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="font-medium">Dist. Arroyomolinos:</span>
                    </div>
                    <span className="font-bold text-sm">{formatDistance(selectedProperty.distanceToRef)}</span>
                  </div>
                )}
                {selectedProperty.distanceToGetafe != null && (
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-center justify-between text-blue-800 text-xs">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span className="font-medium">Dist. Getafe:</span>
                    </div>
                    <span className="font-bold text-sm">{formatDistance(selectedProperty.distanceToGetafe)}</span>
                  </div>
                )}
              </div>

              {/* Special circumstances / restrictions alert in modal */}
              {(() => {
                const modalCircs = detectPropertyCircumstances(selectedProperty);
                if (modalCircs.length === 0) return null;
                return (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 space-y-2">
                    <p className="text-xs font-bold text-amber-900">
                      ⚠️ Condiciones especiales de acceso o compra detectadas:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {modalCircs.map((circ) => {
                        const info = CIRCUMSTANCE_INFO[circ];
                        if (!info) return null;
                        return (
                          <span
                            key={circ}
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                              info.badgeClass
                            )}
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

              {/* Specs Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
                  <Bed className="w-4 h-4 text-blue-600 mx-auto mb-1" />
                  <span className="text-xs text-slate-400 block">Dormitorios</span>
                  <span className="text-base font-bold text-slate-900">{selectedProperty.rooms ?? '-'}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
                  <Bath className="w-4 h-4 text-blue-600 mx-auto mb-1" />
                  <span className="text-xs text-slate-400 block">Baños</span>
                  <span className="text-base font-bold text-slate-900">{selectedProperty.bathrooms ?? '-'}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
                  <Maximize2 className="w-4 h-4 text-blue-600 mx-auto mb-1" />
                  <span className="text-xs text-slate-400 block">Superficie</span>
                  <span className="text-base font-bold text-slate-900">
                    {selectedProperty.size ? formatSize(selectedProperty.size) : '-'}
                  </span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
                  <Building2 className="w-4 h-4 text-blue-600 mx-auto mb-1" />
                  <span className="text-xs text-slate-400 block">Parcela</span>
                  <span className="text-base font-bold text-slate-900">
                    {selectedProperty.plotSize ? formatSize(selectedProperty.plotSize) : '-'}
                  </span>
                </div>
              </div>

              {/* Description */}
              {selectedProperty.description && (
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-slate-900">Descripción</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
                    {selectedProperty.description}
                  </p>
                </div>
              )}

              {/* Technical Details: Catastro, Auction, Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
                {selectedProperty.contact && (
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-between">
                    <span className="text-slate-400">Contacto:</span>
                    <a
                      href={`tel:${selectedProperty.contact.replace(/[^0-9+]/g, '')}`}
                      className="font-bold text-blue-600 hover:underline"
                    >
                      {selectedProperty.contact}
                    </a>
                  </div>
                )}

                {selectedProperty.cadastralRef && (
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-between">
                    <span className="text-slate-400">Ref. Catastral:</span>
                    <a
                      href="https://www1.sedecatastro.gob.es/CYCACTecnico/OVCBusqueda.aspx"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-blue-600 hover:underline"
                    >
                      {selectedProperty.cadastralRef} ↗
                    </a>
                  </div>
                )}

                {selectedProperty.yearBuilt && (
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-between">
                    <span className="text-slate-400">Año construcción:</span>
                    <span className="font-semibold text-slate-900">{selectedProperty.yearBuilt}</span>
                  </div>
                )}

                {selectedProperty.auctionEndDate && (
                  <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-amber-900 flex items-center justify-between">
                    <span className="font-semibold">Fin subasta:</span>
                    <span className="font-bold">{formatDate(selectedProperty.auctionEndDate)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FavoriteButton propertyId={selectedProperty.id} />
                <Link
                  href={`/propiedad/${selectedProperty.id}`}
                  className="text-xs text-slate-500 hover:text-blue-600 underline font-medium"
                >
                  Abrir ficha completa ↗
                </Link>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={selectedProperty.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-xl text-xs sm:text-sm transition shadow-sm"
                >
                  <span>Ver oferta en {SOURCE_LABELS[selectedProperty.source] || selectedProperty.source}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
