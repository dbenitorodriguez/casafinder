export const REFERENCE_POINTS = {
  ARROYOMOLINOS: {
    name: 'Arroyomolinos',
    lat: 40.2683,
    lon: -3.9231,
  },
  GETAFE: {
    name: 'Getafe',
    lat: 40.3083,
    lon: -3.7327,
  },
} as const;

export const REFERENCE_POINT = REFERENCE_POINTS.ARROYOMOLINOS;

export const SEARCH_ZONES = [
  { name: 'Arroyomolinos', lat: 40.2683, lon: -3.9231 },
  { name: 'Getafe', lat: 40.3083, lon: -3.7327 },
  { name: 'Serranillos del Valle', lat: 40.1894, lon: -3.8169 },
  { name: 'Ugena', lat: 40.1497, lon: -3.8464 },
  { name: 'Carranque', lat: 40.1733, lon: -3.9167 },
  { name: 'Griñón', lat: 40.2117, lon: -3.8550 },
  { name: 'Illescas', lat: 40.1264, lon: -3.8467 },
  { name: 'Cubas de la Sagra', lat: 40.2000, lon: -3.8300 },
  { name: 'Navalcarnero', lat: 40.2889, lon: -3.9983 },
  { name: 'Torrejón de la Calzada', lat: 40.2000, lon: -3.7983 },
  { name: 'Torrejón de Velasco', lat: 40.1833, lon: -3.7733 },
  { name: 'Batres', lat: 40.2500, lon: -3.9500 },
  { name: 'Casarrubuelos', lat: 40.1750, lon: -3.8233 },
  { name: 'Humanes de Madrid', lat: 40.2500, lon: -3.8300 },
  { name: 'El Álamo', lat: 40.2333, lon: -3.9833 },
  { name: 'Villaviciosa de Odón', lat: 40.3583, lon: -3.9017 },
  { name: 'Brunete', lat: 40.4000, lon: -3.9917 },
  { name: 'Moraleja de Enmedio', lat: 40.2333, lon: -3.8667 },
  { name: 'Móstoles', lat: 40.3228, lon: -3.8647 },
  { name: 'Fuenlabrada', lat: 40.2839, lon: -3.8000 },
  { name: 'Parla', lat: 40.2361, lon: -3.7736 },
] as const;

export const SEARCH_CONFIG = {
  maxPrice: 800000,
  radiusKm: 25,
  defaultPageSize: 25,
  propertyTypes: ['CHALET', 'CASA', 'ADOSADO', 'PAREADO', 'FINCA', 'PISO'] as const,
} as const;

export const SOURCE_LABELS: Record<string, string> = {
  IDEALISTA: 'Idealista',
  FOTOCASA: 'Fotocasa',
  PISOS: 'Pisos.com',
  BOE_SUBASTAS: 'Subastas BOE',
  SOLVIA: 'Solvia',
  HAYA: 'Haya Real Estate',
  SERVIHABITAT: 'Servihabitat',
  ALTAMIRA: 'Altamira',
  ALISEDA: 'Aliseda',
  SAREB: 'Sareb',
};

export const SOURCE_ICONS: Record<string, string> = {
  IDEALISTA: '🏠',
  FOTOCASA: '📸',
  PISOS: '🏡',
  BOE_SUBASTAS: '⚖️',
  SOLVIA: '🏦',
  HAYA: '🏦',
  SERVIHABITAT: '🏦',
  ALTAMIRA: '🏦',
  ALISEDA: '🏦',
  SAREB: '🏛️',
};

export const FAVORITE_LABELS: Record<string, { label: string; icon: string }> = {
  ME_GUSTA: { label: 'Me gusta', icon: '⭐' },
  ME_ENCANTA: { label: 'Me encanta', icon: '❤️' },
  PARA_VER: { label: 'Para ver', icon: '👁️' },
};

export const CIRCUMSTANCE_INFO: Record<
  string,
  { label: string; shortLabel: string; icon: string; badgeClass: string }
> = {
  OKUPADO: {
    label: 'Okupado / Sin posesión',
    shortLabel: 'Okupado / Sin posesión',
    icon: '⚠️',
    badgeClass: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800',
  },
  NO_VISITABLE: {
    label: 'Sin acceso / No visitable',
    shortLabel: 'No visitable',
    icon: '🔒',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800',
  },
  ALQUILADO: {
    label: 'Alquilado / Con inquilino',
    shortLabel: 'Alquilado',
    icon: '📄',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  },
  SUBASTA: {
    label: 'Subasta / Cesión de remate',
    shortLabel: 'Subasta / Remate',
    icon: '⚖️',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800',
  },
  NUDA_PROPIEDAD: {
    label: 'Nuda propiedad / Proindiviso',
    shortLabel: 'Nuda propiedad',
    icon: '📜',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800',
  },
  NO_HIPOTECABLE: {
    label: 'No hipotecable / Solo contado',
    shortLabel: 'No hipotecable',
    icon: '💶',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
  },
};
