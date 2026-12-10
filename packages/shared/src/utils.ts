/**
 * Calculate the distance between two geographic points using the Haversine formula.
 * @returns Distance in kilometers
 */
export function haversineDistance(
  lat1: number, lon1: number,
  lat2: number, lon2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Format price in euros with Spanish locale
 */
export function formatPrice(price: number): string {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
}

/**
 * Format distance in km with 1 decimal
 */
export function formatDistance(km: number): string {
  return `${km.toFixed(1)} km`;
}

/**
 * Format size in m²
 */
export function formatSize(m2: number): string {
  return `${m2} m²`;
}

/**
 * Format date in Spanish locale
 */
export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(date));
}

import { PropertyCircumstance, AccessFilterMode } from './types';

/**
 * Format short date
 */
export function formatDateShort(date: string | Date): string {
  return new Intl.DateTimeFormat('es-ES', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(date));
}

const CIRCUMSTANCE_PATTERNS: Array<{ type: PropertyCircumstance; regexes: RegExp[] }> = [
  {
    type: PropertyCircumstance.OKUPADO,
    regexes: [
      /\bokupad[oa]s?\b/i,
      /(?<!des)\bocupad[oa]s?\b/i,
      /posible ocupaci[oó]n/i,
      /estado ocupacional/i,
      /sin posesi[oó]n/i,
      /sin justo t[ií]tulo/i,
      /\bokupa\b/i,
    ],
  },
  {
    type: PropertyCircumstance.NO_VISITABLE,
    regexes: [
      /sin acceso/i,
      /no visitable/i,
      /no se puede visitar/i,
      /no es posible visitar/i,
      /no podemos dar acceso/i,
      /sin posibilidad de visita/i,
    ],
  },
  {
    type: PropertyCircumstance.ALQUILADO,
    regexes: [
      /(?<!sin\s)\balquilad[oa]s?\b/i,
      /\barrendad[oa]s?\b/i,
      /con inquilino/i,
      /renta actual:/i,
    ],
  },
  {
    type: PropertyCircumstance.SUBASTA,
    regexes: [
      /cesi[oó]n de remate/i,
      /en proceso de subasta/i,
      /subasta judicial/i,
      /subasta electr[oó]nica/i,
    ],
  },
  {
    type: PropertyCircumstance.NUDA_PROPIEDAD,
    regexes: [
      /nuda propiedad/i,
      /\bproindiviso\b/i,
      /\busufruct[oa]\b/i,
    ],
  },
  {
    type: PropertyCircumstance.NO_HIPOTECABLE,
    regexes: [
      /no hipotecable/i,
      /no admite hipoteca/i,
      /no se puede financiar/i,
      /sin financiaci[oó]n/i,
      /solo (?:al )?contado/i,
    ],
  },
];

/**
 * Detect circumstances that make access or purchase difficult (squatted, rented, no access, auction, bare ownership, etc.).
 */
export function detectPropertyCircumstances(prop: {
  title?: string | null;
  description?: string | null;
  source?: string | null;
  auctionEndDate?: string | Date | null;
}): PropertyCircumstance[] {
  const detected: PropertyCircumstance[] = [];
  const text = `${prop.title || ''} ${prop.description || ''}`;

  for (const rule of CIRCUMSTANCE_PATTERNS) {
    if (rule.regexes.some((rx) => rx.test(text))) {
      detected.push(rule.type);
    }
  }

  if (
    !detected.includes(PropertyCircumstance.SUBASTA) &&
    (prop.source === 'BOE_SUBASTAS' || Boolean(prop.auctionEndDate))
  ) {
    detected.push(PropertyCircumstance.SUBASTA);
  }

  return detected;
}

/**
 * Check whether a property matches the access/circumstance filter criteria.
 */
export function matchesAccessFilter(
  prop: {
    title?: string | null;
    description?: string | null;
    source?: string | null;
    auctionEndDate?: string | Date | null;
  },
  accessFilter?: AccessFilterMode | string | null,
  selectedCircumstances?: string[]
): boolean {
  const circumstances = detectPropertyCircumstances(prop);

  if (accessFilter === 'clean') {
    return circumstances.length === 0;
  }

  if (accessFilter === 'restricted') {
    if (circumstances.length === 0) return false;
    if (selectedCircumstances && selectedCircumstances.length > 0) {
      return circumstances.some((c) => selectedCircumstances.includes(c));
    }
    return true;
  }

  if (selectedCircumstances && selectedCircumstances.length > 0) {
    return circumstances.some((c) => selectedCircumstances.includes(c));
  }

  return true;
}

export interface PropertyFilterCriteria {
  maxPrice?: number | null;
  minRooms?: number;
  towns?: string[];
  propertyTypes?: string[];
  sources?: string[];
  accessFilter?: AccessFilterMode | string | null;
  circumstances?: string[];
}

/**
 * Filter a list of properties uniformly across API routes and exports.
 */
export function filterPropertyList<
  T extends {
    price: number;
    rooms?: number | null;
    town: string;
    propertyType: string;
    source: string;
    title?: string | null;
    description?: string | null;
    auctionEndDate?: string | Date | null;
  }
>(items: T[], criteria: PropertyFilterCriteria): T[] {
  const townSet =
    criteria.towns && criteria.towns.length > 0
      ? new Set(criteria.towns.map((t) => t.trim().toLowerCase()).filter(Boolean))
      : null;
  const typeSet =
    criteria.propertyTypes && criteria.propertyTypes.length > 0
      ? new Set(criteria.propertyTypes.map((t) => t.trim().toUpperCase()).filter(Boolean))
      : null;
  const sourceSet =
    criteria.sources && criteria.sources.length > 0
      ? new Set(criteria.sources.map((s) => s.trim().toUpperCase()).filter(Boolean))
      : null;

  return items.filter((p) => {
    if (criteria.maxPrice != null && p.price > criteria.maxPrice) return false;
    if (criteria.minRooms && criteria.minRooms > 0 && (p.rooms || 0) < criteria.minRooms) return false;
    if (townSet && townSet.size > 0 && !townSet.has(p.town.toLowerCase())) return false;
    if (typeSet && typeSet.size > 0 && !typeSet.has(p.propertyType)) return false;
    if (sourceSet && sourceSet.size > 0 && !sourceSet.has(p.source)) return false;
    if (!matchesAccessFilter(p, criteria.accessFilter, criteria.circumstances)) return false;
    return true;
  });
}
