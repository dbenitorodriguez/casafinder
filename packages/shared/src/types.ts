export enum Source {
  IDEALISTA = 'IDEALISTA',
  FOTOCASA = 'FOTOCASA',
  PISOS = 'PISOS',
  BOE_SUBASTAS = 'BOE_SUBASTAS',
  SOLVIA = 'SOLVIA',
  HAYA = 'HAYA',
  SERVIHABITAT = 'SERVIHABITAT',
  ALTAMIRA = 'ALTAMIRA',
  ALISEDA = 'ALISEDA',
  SAREB = 'SAREB',
}

export enum PropertyType {
  CHALET = 'CHALET',
  CASA = 'CASA',
  ADOSADO = 'ADOSADO',
  PAREADO = 'PAREADO',
  FINCA = 'FINCA',
  PISO = 'PISO',
  OTRO = 'OTRO',
}

export enum PropertyCircumstance {
  OKUPADO = 'OKUPADO',
  NO_VISITABLE = 'NO_VISITABLE',
  ALQUILADO = 'ALQUILADO',
  SUBASTA = 'SUBASTA',
  NUDA_PROPIEDAD = 'NUDA_PROPIEDAD',
  NO_HIPOTECABLE = 'NO_HIPOTECABLE',
}

export type AccessFilterMode = 'all' | 'clean' | 'restricted';

export enum FavoriteLevel {
  ME_GUSTA = 'ME_GUSTA',
  ME_ENCANTA = 'ME_ENCANTA',
  PARA_VER = 'PARA_VER',
}

export interface PropertyData {
  id: string;
  externalId: string | null;
  source: Source;
  sourceUrl: string;
  title: string;
  description: string | null;
  price: number;
  rooms: number | null;
  bathrooms: number | null;
  size: number | null;
  plotSize: number | null;
  propertyType: PropertyType;
  town: string;
  province: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  distanceToRef: number | null;
  distanceToGetafe?: number | null;
  contact: string | null;
  imageUrls: string[];
  cadastralRef: string | null;
  yearBuilt: number | null;
  bankDiscount: number | null;
  auctionEndDate: string | null;
  isActive: boolean;
  firstSeenAt: string;
  lastSeenAt: string;
}

export interface FavoriteData {
  id: string;
  propertyId: string;
  userId: string;
  level: FavoriteLevel;
  notes: string | null;
  createdAt: string;
}

export interface PriceChangeData {
  id: string;
  propertyId: string;
  oldPrice: number;
  newPrice: number;
  changedAt: string;
}

export interface SearchParams {
  maxPrice?: number;
  minRooms?: number;
  towns?: string[];
  propertyTypes?: PropertyType[];
  sources?: Source[];
  favoriteLevel?: FavoriteLevel;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
  sortBy?: 'distance' | 'distanceGetafe' | 'price' | 'firstSeenAt';
  sortOrder?: 'asc' | 'desc';
}

export interface SearchResult {
  properties: PropertyData[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface RawProperty {
  externalId: string;
  source: Source;
  sourceUrl: string;
  title: string;
  description?: string;
  price: number;
  rooms?: number;
  bathrooms?: number;
  size?: number;
  plotSize?: number;
  propertyType: PropertyType;
  town: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  contact?: string;
  imageUrls?: string[];
  cadastralRef?: string;
  yearBuilt?: number;
  bankDiscount?: number;
  auctionEndDate?: string;
}

export interface IScraper {
  name: string;
  source: Source;
  search(params: ScraperSearchParams): Promise<RawProperty[]>;
}

export interface ScraperSearchParams {
  maxPrice: number;
  centerLat: number;
  centerLon: number;
  radiusKm: number;
  propertyTypes: PropertyType[];
}
