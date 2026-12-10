'use client';

import React, { useState, useEffect, useTransition } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import {
  SEARCH_ZONES,
  SEARCH_CONFIG,
  PropertyType,
  PropertyCircumstance,
  AccessFilterMode,
  CIRCUMSTANCE_INFO,
  Source,
  SOURCE_LABELS,
  SOURCE_ICONS,
  formatPrice,
} from '@casafinder/shared';
import { Filter, RotateCcw, ChevronDown, ChevronUp, Check } from 'lucide-react';
import { cn } from '@/lib/cn';

const ALL_PROPERTY_TYPES: PropertyType[] = [
  PropertyType.CHALET,
  PropertyType.CASA,
  PropertyType.ADOSADO,
  PropertyType.PAREADO,
  PropertyType.FINCA,
  PropertyType.PISO,
  PropertyType.OTRO,
];

const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  [PropertyType.CHALET]: '🏡 Chalet',
  [PropertyType.CASA]: '🏠 Casa',
  [PropertyType.ADOSADO]: '🏘️ Adosado',
  [PropertyType.PAREADO]: '🏚️ Pareado',
  [PropertyType.FINCA]: '🌿 Finca',
  [PropertyType.PISO]: '🏢 Piso',
  [PropertyType.OTRO]: '📦 Otro',
};

const ALL_SOURCES: Source[] = [
  Source.IDEALISTA,
  Source.FOTOCASA,
  Source.PISOS,
  Source.BOE_SUBASTAS,
  Source.SOLVIA,
  Source.HAYA,
  Source.SERVIHABITAT,
  Source.ALTAMIRA,
  Source.ALISEDA,
  Source.SAREB,
];

const ALL_CIRCUMSTANCES: PropertyCircumstance[] = [
  PropertyCircumstance.OKUPADO,
  PropertyCircumstance.NO_VISITABLE,
  PropertyCircumstance.ALQUILADO,
  PropertyCircumstance.SUBASTA,
  PropertyCircumstance.NUDA_PROPIEDAD,
  PropertyCircumstance.NO_HIPOTECABLE,
];

const DEFAULT_MAX_PRICE = 360000;
const SLIDER_CEILING = SEARCH_CONFIG.maxPrice;

export default function FilterBar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [townDropdownOpen, setTownDropdownOpen] = useState(false);

  const [noPriceLimit, setNoPriceLimit] = useState<boolean>(false);
  const [maxPrice, setMaxPrice] = useState<number>(DEFAULT_MAX_PRICE);
  const [maxPriceInput, setMaxPriceInput] = useState<string>(DEFAULT_MAX_PRICE.toString());
  const [minRooms, setMinRooms] = useState<number>(0);
  const [selectedTowns, setSelectedTowns] = useState<string[]>([]);
  const [selectedPropertyTypes, setSelectedPropertyTypes] = useState<PropertyType[]>([]);
  const [selectedSources, setSelectedSources] = useState<Source[]>([]);
  const [accessFilter, setAccessFilter] = useState<AccessFilterMode>('all');
  const [selectedCircumstances, setSelectedCircumstances] = useState<PropertyCircumstance[]>([]);

  useEffect(() => {
    const priceParam = searchParams.get('maxPrice');
    if (priceParam === 'none' || priceParam === 'all') {
      setNoPriceLimit(true);
      setMaxPrice(SLIDER_CEILING);
      setMaxPriceInput('');
    } else {
      setNoPriceLimit(false);
      const parsed = priceParam ? parseInt(priceParam, 10) : DEFAULT_MAX_PRICE;
      const priceVal = !isNaN(parsed) && parsed > 0 ? parsed : DEFAULT_MAX_PRICE;
      setMaxPrice(priceVal);
      setMaxPriceInput(priceVal.toString());
    }
    const roomsParam = searchParams.get('minRooms');
    setMinRooms(roomsParam ? parseInt(roomsParam, 10) : 0);
    const townsParam = searchParams.get('towns');
    setSelectedTowns(townsParam ? townsParam.split(',').filter(Boolean) : []);
    const typesParam = searchParams.get('propertyTypes');
    setSelectedPropertyTypes(typesParam ? (typesParam.split(',').filter(Boolean) as PropertyType[]) : []);
    const sourcesParam = searchParams.get('sources');
    setSelectedSources(sourcesParam ? (sourcesParam.split(',').filter(Boolean) as Source[]) : []);
    const accessParam = searchParams.get('accessFilter') as AccessFilterMode | null;
    setAccessFilter(accessParam === 'clean' || accessParam === 'restricted' ? accessParam : 'all');
    const circParam = searchParams.get('circumstances');
    setSelectedCircumstances(
      circParam ? (circParam.split(',').filter(Boolean) as PropertyCircumstance[]) : []
    );
  }, [searchParams]);

  const handlePriceSlider = (value: number) => {
    setNoPriceLimit(false);
    setMaxPrice(value);
    setMaxPriceInput(value.toString());
  };

  const handlePriceInput = (raw: string) => {
    const digits = raw.replace(/[^0-9]/g, '');
    setMaxPriceInput(digits);
    if (!digits) {
      return;
    }
    setNoPriceLimit(false);
    const num = parseInt(digits, 10);
    if (!isNaN(num) && num >= 10000) {
      setMaxPrice(num);
    }
  };

  const handlePriceInputBlur = () => {
    if (noPriceLimit) return;
    if (!maxPriceInput.trim()) {
      setNoPriceLimit(true);
      return;
    }
    const num = parseInt(maxPriceInput, 10);
    if (isNaN(num) || num < 10000) {
      setMaxPrice(DEFAULT_MAX_PRICE);
      setMaxPriceInput(DEFAULT_MAX_PRICE.toString());
    } else {
      setMaxPrice(num);
      setMaxPriceInput(num.toString());
    }
  };

  const toggleNoLimit = () => {
    if (!noPriceLimit) {
      setNoPriceLimit(true);
      setMaxPriceInput('');
    } else {
      setNoPriceLimit(false);
      const restored = maxPrice >= 10000 ? maxPrice : DEFAULT_MAX_PRICE;
      setMaxPrice(restored);
      setMaxPriceInput(restored.toString());
    }
  };

  const handleApply = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('page');
    if (noPriceLimit) {
      params.set('maxPrice', 'none');
    } else if (maxPrice !== DEFAULT_MAX_PRICE) {
      params.set('maxPrice', maxPrice.toString());
    } else {
      params.delete('maxPrice');
    }
    if (minRooms > 0) { params.set('minRooms', minRooms.toString()); } else { params.delete('minRooms'); }
    if (selectedTowns.length > 0) { params.set('towns', selectedTowns.join(',')); } else { params.delete('towns'); }
    if (selectedPropertyTypes.length > 0) { params.set('propertyTypes', selectedPropertyTypes.join(',')); } else { params.delete('propertyTypes'); }
    if (selectedSources.length > 0) { params.set('sources', selectedSources.join(',')); } else { params.delete('sources'); }
    if (accessFilter !== 'all') {
      params.set('accessFilter', accessFilter);
    } else {
      params.delete('accessFilter');
    }
    if (accessFilter === 'restricted' && selectedCircumstances.length > 0) {
      params.set('circumstances', selectedCircumstances.join(','));
    } else {
      params.delete('circumstances');
    }
    startTransition(() => {
      const qs = params.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname);
    });
  };

  const handleReset = () => {
    setNoPriceLimit(false);
    setMaxPrice(DEFAULT_MAX_PRICE);
    setMaxPriceInput(DEFAULT_MAX_PRICE.toString());
    setMinRooms(0);
    setSelectedTowns([]);
    setSelectedPropertyTypes([]);
    setSelectedSources([]);
    setAccessFilter('all');
    setSelectedCircumstances([]);
    startTransition(() => { router.push(pathname); });
  };

  const toggleTown = (t: string) => setSelectedTowns((p) => p.includes(t) ? p.filter((x) => x !== t) : [...p, t]);
  const togglePropertyType = (t: PropertyType) => setSelectedPropertyTypes((p) => p.includes(t) ? p.filter((x) => x !== t) : [...p, t]);
  const toggleSource = (s: Source) => setSelectedSources((p) => p.includes(s) ? p.filter((x) => x !== s) : [...p, s]);
  const toggleCircumstance = (c: PropertyCircumstance) =>
    setSelectedCircumstances((p) => p.includes(c) ? p.filter((x) => x !== c) : [...p, c]);

  const hasActiveFilters = selectedTowns.length > 0 || selectedPropertyTypes.length > 0 || selectedSources.length > 0 || minRooms > 0 || noPriceLimit || maxPrice !== DEFAULT_MAX_PRICE || accessFilter !== 'all' || selectedCircumstances.length > 0;

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm">
      <div className="flex items-center justify-between sm:hidden">
        <button type="button" onClick={() => setIsOpenMobile((p) => !p)} className="flex w-full items-center justify-between font-semibold text-foreground py-1">
          <span className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-primary" />
            <span>Filtros de búsqueda</span>
            {hasActiveFilters && <span className="inline-flex h-2 w-2 rounded-full bg-primary" />}
          </span>
          {isOpenMobile ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
        </button>
      </div>

      <div className={cn('space-y-6 pt-2 sm:pt-0', !isOpenMobile && 'hidden sm:block')}>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="priceRange" className="text-sm font-semibold text-foreground">Precio máximo:</label>
              <span className="text-sm font-bold text-primary">
                {noPriceLimit ? 'Sin límite' : formatPrice(maxPrice)}
              </span>
            </div>
            <input id="priceRange" type="range" min={50000} max={SLIDER_CEILING} step={5000}
              value={noPriceLimit ? SLIDER_CEILING : Math.min(maxPrice, SLIDER_CEILING)}
              onChange={(e) => handlePriceSlider(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-secondary accent-primary"
            />
            <div className="flex items-center gap-2 mt-1">
              <input
                type="text" inputMode="numeric"
                value={maxPriceInput}
                onChange={(e) => handlePriceInput(e.target.value)}
                onBlur={handlePriceInputBlur}
                onKeyDown={(e) => { if (e.key === 'Enter') { handlePriceInputBlur(); handleApply(); } }}
                placeholder={noPriceLimit ? 'Sin límite de precio' : 'Ej: 450000'}
                aria-label="Precio máximo personalizado en euros"
                className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <span className="text-xs text-muted-foreground font-semibold whitespace-nowrap">€</span>
              <button
                type="button"
                onClick={toggleNoLimit}
                className={cn(
                  'rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors',
                  noPriceLimit
                    ? 'border-primary bg-primary text-primary-foreground font-semibold'
                    : 'border-input bg-background hover:bg-muted text-muted-foreground hover:text-foreground'
                )}
              >
                Sin límite
              </button>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>50.000 €</span>
              <span>{formatPrice(SLIDER_CEILING)}+</span>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="minRooms" className="text-sm font-semibold text-foreground">Habitaciones mínimas:</label>
            <div className="flex flex-wrap gap-1.5">
              {[0, 1, 2, 3, 4, 5].map((num) => (
                <button key={num} type="button" onClick={() => setMinRooms(num)}
                  className={cn('flex-1 min-w-[42px] rounded-md border py-1.5 text-xs font-medium transition-colors',
                    minRooms === num ? 'border-primary bg-primary text-primary-foreground font-semibold' : 'border-input bg-background hover:bg-muted text-foreground')}>
                  {num === 0 ? 'Todas' : `${num}+`}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 relative">
            <label className="text-sm font-semibold text-foreground">
              Poblaciones ({selectedTowns.length > 0 ? `${selectedTowns.length} elegidas` : 'Todas'}):
            </label>
            <div className="relative">
              <button type="button" onClick={() => setTownDropdownOpen((p) => !p)}
                className="flex w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground hover:bg-muted focus:outline-none focus:ring-2 focus:ring-primary">
                <span className="truncate">{selectedTowns.length === 0 ? 'Todas las poblaciones' : selectedTowns.join(', ')}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground ml-2" />
              </button>
              {townDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setTownDropdownOpen(false)} />
                  <div className="absolute left-0 right-0 z-50 mt-1 max-h-60 overflow-y-auto rounded-md border border-border bg-card p-2 shadow-lg">
                    <div className="flex items-center justify-between border-b pb-2 mb-2 px-1 text-xs">
                      <span className="font-medium text-muted-foreground">Poblaciones en radio</span>
                      {selectedTowns.length > 0 && (
                        <button type="button" onClick={() => setSelectedTowns([])} className="text-primary hover:underline text-xs">Deseleccionar</button>
                      )}
                    </div>
                    <div className="space-y-1">
                      {SEARCH_ZONES.map((zone) => {
                        const isChecked = selectedTowns.includes(zone.name);
                        return (
                          <label key={zone.name} className={cn('flex cursor-pointer items-center justify-between rounded px-2 py-1.5 text-xs hover:bg-muted transition-colors', isChecked && 'bg-primary/10 font-medium')}>
                            <span className="text-foreground">{zone.name}</span>
                            <input type="checkbox" checked={isChecked} onChange={() => toggleTown(zone.name)} className="h-4 w-4 rounded border-input text-primary focus:ring-primary" />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-2 border-t pt-4">
          <label className="text-sm font-semibold text-foreground">Tipo de inmueble:</label>
          <div className="flex flex-wrap gap-2">
            {ALL_PROPERTY_TYPES.map((type) => {
              const isChecked = selectedPropertyTypes.includes(type);
              return (
                <button key={type} type="button" onClick={() => togglePropertyType(type)}
                  className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                    isChecked ? 'border-primary bg-primary text-primary-foreground shadow-xs' : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground')}>
                  {isChecked && <Check className="h-3 w-3" />}
                  <span>{PROPERTY_TYPE_LABELS[type]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3 border-t pt-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
            <label className="text-sm font-semibold text-foreground">
              Acceso y condiciones de compra:
            </label>
            <span className="text-xs text-muted-foreground">
              Detecta okupados, sin posesión, no visitables, alquilados, nuda propiedad o subastas
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setAccessFilter('all');
                setSelectedCircumstances([]);
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                accessFilter === 'all'
                  ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                  : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <span>Todos los inmuebles</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAccessFilter('clean');
                setSelectedCircumstances([]);
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                accessFilter === 'clean'
                  ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                  : 'border-border bg-background text-muted-foreground hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300'
              )}
            >
              <span>✅ Sin restricciones (acceso y compra normal)</span>
            </button>
            <button
              type="button"
              onClick={() => setAccessFilter('restricted')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                accessFilter === 'restricted'
                  ? 'border-amber-600 bg-amber-600 text-white shadow-xs'
                  : 'border-border bg-background text-muted-foreground hover:bg-amber-50 hover:text-amber-800 hover:border-amber-300'
              )}
            >
              <span>⚠️ Okupados o con restricciones</span>
            </button>
          </div>

          {accessFilter === 'restricted' && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 space-y-2">
              <p className="text-xs font-medium text-amber-900">
                Filtrar por circunstancia específica (opcional, si no eliges ninguna se muestran todas):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ALL_CIRCUMSTANCES.map((circ) => {
                  const info = CIRCUMSTANCE_INFO[circ];
                  const isChecked = selectedCircumstances.includes(circ);
                  return (
                    <button
                      key={circ}
                      type="button"
                      onClick={() => toggleCircumstance(circ)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                        isChecked
                          ? 'border-amber-700 bg-amber-700 text-white shadow-xs'
                          : 'border-amber-300 bg-white text-amber-900 hover:bg-amber-100'
                      )}
                    >
                      {isChecked && <Check className="h-3 w-3" />}
                      <span>{info.icon}</span>
                      <span>{info.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2 border-t pt-4">
          <label className="text-sm font-semibold text-foreground">Portales y fuentes:</label>
          <div className="flex flex-wrap gap-2">
            {ALL_SOURCES.map((src) => {
              const isChecked = selectedSources.includes(src);
              const label = SOURCE_LABELS[src] || src;
              const icon = SOURCE_ICONS[src] || '';
              return (
                <button key={src} type="button" onClick={() => toggleSource(src)}
                  className={cn('inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                    isChecked ? 'border-primary bg-primary/10 text-primary font-semibold ring-1 ring-primary' : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground')}>
                  <span>{icon}</span>
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 border-t pt-4">
          <button type="button" onClick={handleReset} disabled={isPending}
            className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
            <RotateCcw className="h-4 w-4" />
            <span>Limpiar filtros</span>
          </button>
          <button type="button" onClick={() => handleApply()} disabled={isPending}
            className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">
            <Filter className="h-4 w-4" />
            <span>{isPending ? 'Buscando...' : 'Aplicar filtros'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
