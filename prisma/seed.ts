import { PrismaClient, Source, PropertyType, FavoriteLevel, SearchRunStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// Reference coordinates: Arroyomolinos (Madrid)
const REF_LATITUDE = 40.2683;
const REF_LONGITUDE = -3.9231;

/**
 * Calculates the Haversine distance in kilometers between two geographic coordinates.
 * Defaults the target reference to Arroyomolinos (40.2683, -3.9231).
 */
function calculateDistanceToRef(
  latitude: number,
  longitude: number,
  refLat: number = REF_LATITUDE,
  refLon: number = REF_LONGITUDE
): number {
  const EARTH_RADIUS_KM = 6371;
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

  const deltaLat = toRadians(refLat - latitude);
  const deltaLon = toRadians(refLon - longitude);

  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(toRadians(latitude)) *
      Math.cos(toRadians(refLat)) *
      Math.sin(deltaLon / 2) *
      Math.sin(deltaLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = EARTH_RADIUS_KM * c;

  // Round to one decimal place (e.g., 7.4 km)
  return Math.round(distanceKm * 10) / 10;
}

interface SeedProperty {
  externalId: string;
  source: Source;
  sourceUrl: string;
  title: string;
  description: string;
  price: number;
  rooms: number;
  bathrooms: number;
  size: number;
  plotSize: number;
  propertyType: PropertyType;
  town: string;
  province: string;
  address: string;
  latitude: number;
  longitude: number;
  contact: string | null;
  imageUrls: string[];
  cadastralRef: string;
  yearBuilt: number;
  bankDiscount: number | null;
  auctionEndDate: Date | null;
  isActive: boolean;
}

const mockProperties: SeedProperty[] = [
  {
    externalId: 'BOE-SUB-2024-28194',
    source: Source.BOE_SUBASTAS,
    sourceUrl: 'https://subastas.boe.es/subastas_ava.php?campo%5B0%5D=SUBASTA.ESTADO&dato%5B0%5D=EJ&campo%5B1%5D=BIEN.TIPO&dato%5B1%5D=I&campo%5B2%5D=BIEN.PROVINCIA&dato%5B2%5D=28',
    title: 'Chalet independiente en Urbanización Los Corzos',
    description:
      'Vivienda unifamiliar aislada de dos plantas sobre rasante y sótano destinado a garaje y bodega. Parcela ajardinada con piscina de obra individual. Procedimiento de ejecución hipotecaria núm. 482/2023 seguido en Juzgado de 1ª Instancia e Instrucción nº 2 de Navalcarnero. Ocupación pendiente de verificar.',
    price: 215000,
    rooms: 4,
    bathrooms: 3,
    size: 245,
    plotSize: 520,
    propertyType: PropertyType.CHALET,
    town: 'Serranillos del Valle',
    province: 'Madrid',
    address: 'Calle de los Almendros, 14',
    latitude: 40.2045,
    longitude: -3.886,
    contact: null,
    imageUrls: [
      'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80',
    ],
    cadastralRef: '5839201VK3753N0001AZ',
    yearBuilt: 2004,
    bankDiscount: 25.5,
    auctionEndDate: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000), // In 25 days
    isActive: true,
  },
  {
    externalId: 'SOLVIA-892147',
    source: Source.SOLVIA,
    sourceUrl: 'https://www.solvia.es/es',
    title: 'Chalet adosado de esquina con patio amplio',
    description:
      'Estupendo chalet adosado en esquina en el casco urbano de Ugena. Distribuido en dos plantas: planta baja con amplio salón comedor independiente con chimenea, cocina amueblada con salida a patio trasero solado de 95m² y aseo de cortesía. Planta primera con 3 dormitorios con armarios empotrados y 2 baños completos (uno en suite principal). Garaje cubierto.',
    price: 179000,
    rooms: 3,
    bathrooms: 2,
    size: 165,
    plotSize: 210,
    propertyType: PropertyType.ADOSADO,
    town: 'Ugena',
    province: 'Toledo',
    address: 'Calle Real, 42',
    latitude: 40.1588,
    longitude: -3.8635,
    contact: '902 333 223 / activos@solvia.es',
    imageUrls: [
      'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=80',
    ],
    cadastralRef: '4192003VK3649S0001TR',
    yearBuilt: 2006,
    bankDiscount: 12.0,
    auctionEndDate: null,
    isActive: true,
  },
  {
    externalId: 'HAYA-6045812',
    source: Source.HAYA,
    sourceUrl: 'https://www.haya.es/',
    title: 'Chalet pareado de entidad bancaria con jardín',
    description:
      'Activo procedente de adjudicación bancaria sin comisión de agencia. Chalet pareado de reciente construcción en Carranque, zona residencial muy tranquila. Consta de 4 dormitorios dobles, espacioso salón con grandes ventanales, cocina office y 3 cuartos de baño. Calefacción individual por gas natural. Financiación hasta el 100% disponible sujeta a estudio bancario.',
    price: 195000,
    rooms: 4,
    bathrooms: 3,
    size: 198,
    plotSize: 280,
    propertyType: PropertyType.PAREADO,
    town: 'Carranque',
    province: 'Toledo',
    address: 'Avenida de los Chopos, 18',
    latitude: 40.1695,
    longitude: -3.8962,
    contact: '917 877 877',
    imageUrls: [
      'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
    ],
    cadastralRef: '8271012VK3687N0001QW',
    yearBuilt: 2008,
    bankDiscount: 18.5,
    auctionEndDate: null,
    isActive: true,
  },
  {
    externalId: 'SERVI-992014',
    source: Source.SERVIHABITAT,
    sourceUrl: 'https://www.servihabitat.com/es',
    title: 'Exclusivo pareado en Las Castañeras',
    description:
      'Fantástico pareado en la cotizada zona de Las Castañeras en Arroyomolinos. Parcela con porche solado, zona de barbacoa y piscina comunitaria. Distribución en 3 plantas: salón de 35m² con chimenea de cassete, cocina amueblada con isla central, 4 dormitorios (principal tipo suite con vestidor y terraza), buhardilla diáfana acondicionada y garaje para 2 vehículos.',
    price: 345000,
    rooms: 4,
    bathrooms: 3,
    size: 260,
    plotSize: 310,
    propertyType: PropertyType.PAREADO,
    town: 'Arroyomolinos',
    province: 'Madrid',
    address: 'Calle Marbella, 9',
    latitude: 40.2715,
    longitude: -3.921,
    contact: '900 152 152',
    imageUrls: [
      'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600573472591-ee6b68d14c68?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600566752355-35792bedcfea?auto=format&fit=crop&w=1200&q=80',
    ],
    cadastralRef: '3182904VK3738S0001MP',
    yearBuilt: 2005,
    bankDiscount: null,
    auctionEndDate: null,
    isActive: true,
  },
  {
    externalId: 'ALTAM-501982',
    source: Source.ALTAMIRA,
    sourceUrl: 'https://www.altamirainmuebles.com/',
    title: 'Chalet independiente en Barrio de la Estación',
    description:
      'Inmueble con precio rebajado procedente de cartera de activos de Santander. Chalet independiente edificado en una sola planta con posibilidad de aprovechamiento bajo cubierta. Parcela de 650 m² con árboles frutales, pozo propio y bodega subterránea. Requiere reforma parcial en baños y cocina.',
    price: 239000,
    rooms: 3,
    bathrooms: 2,
    size: 140,
    plotSize: 650,
    propertyType: PropertyType.CHALET,
    town: 'Navalcarnero',
    province: 'Madrid',
    address: 'Calle Ferrocarril, 31',
    latitude: 40.2912,
    longitude: -4.0123,
    contact: 'info@altamirainmuebles.com',
    imageUrls: [
      'https://images.unsplash.com/photo-1598228723793-52759bba239c?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1588880331179-bc9b93a8cb5e?auto=format&fit=crop&w=1200&q=80',
    ],
    cadastralRef: '7193802VK3879N0001TY',
    yearBuilt: 1989,
    bankDiscount: 20.0,
    auctionEndDate: null,
    isActive: true,
  },
  {
    externalId: 'ALISE-774023',
    source: Source.ALISEDA,
    sourceUrl: 'https://www.alisedainmobiliaria.com/',
    title: 'Chalet adosado céntrico con buhardilla y garaje',
    description:
      'Casa adosada en el centro de Griñón, a pasos de la plaza y colegios. Planta baja con hall recibidor, cocina equipada, aseo y salón con acceso a porche y patio de 60m². Planta superior con 3 dormitorios y 2 baños completos. Buhardilla diáfana de 35m² con tarima y ventana Velux. Lista para entrar a vivir.',
    price: 255000,
    rooms: 3,
    bathrooms: 2,
    size: 185,
    plotSize: 150,
    propertyType: PropertyType.ADOSADO,
    town: 'Griñón',
    province: 'Madrid',
    address: 'Calle de la Luna, 7',
    latitude: 40.214,
    longitude: -3.854,
    contact: null,
    imageUrls: [
      'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600585154363-67eb9e2e2099?auto=format&fit=crop&w=1200&q=80',
    ],
    cadastralRef: '9481723VK3798S0001KJ',
    yearBuilt: 2002,
    bankDiscount: 8.5,
    auctionEndDate: null,
    isActive: true,
  },
  {
    externalId: 'BOE-SUB-2024-31002',
    source: Source.BOE_SUBASTAS,
    sourceUrl: 'https://subastas.boe.es/subastas_ava.php?campo%5B0%5D=SUBASTA.ESTADO&dato%5B0%5D=EJ&campo%5B1%5D=BIEN.TIPO&dato%5B1%5D=I&campo%5B2%5D=BIEN.PROVINCIA&dato%5B2%5D=28',
    title: 'Chalet unifamiliar en Sector 3 El Pinar',
    description:
      'Subasta judicial en vía de apremio. Chalet unifamiliar pareado de tres plantas en Navalcarnero. Parcela de 300 m² con acceso rodado y piscina comunitaria. Tasación judicial en 290.000€. Sin puja mínima estipulada. Depósito del 5% exigido para licitar.',
    price: 168000,
    rooms: 4,
    bathrooms: 3,
    size: 215,
    plotSize: 300,
    propertyType: PropertyType.PAREADO,
    town: 'Navalcarnero',
    province: 'Madrid',
    address: 'Calle de los Pinos, 22',
    latitude: 40.2854,
    longitude: -4.0189,
    contact: null,
    imageUrls: [
      'https://images.unsplash.com/photo-1576941089067-2de3c901e126?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
    ],
    cadastralRef: '6291034VK3862S0001GH',
    yearBuilt: 2007,
    bankDiscount: 42.0,
    auctionEndDate: new Date(Date.now() + 38 * 24 * 60 * 60 * 1000), // In 38 days
    isActive: true,
  },
  {
    externalId: 'SOLVIA-920184',
    source: Source.SOLVIA,
    sourceUrl: 'https://www.solvia.es/es',
    title: 'Chalet independiente con gran parcela y piscina privada',
    description:
      'Vivienda unifamiliar situada en tranquila urbanización de Serranillos del Valle. Cuenta con 780 m² de parcela llana, piscina de gresite con depuradora, cenador de obra y garaje cerrado para dos coches. Interior con 5 dormitorios, cocina con despensa y salón en dos niveles con chimenea tradicional.',
    price: 295000,
    rooms: 5,
    bathrooms: 3,
    size: 280,
    plotSize: 780,
    propertyType: PropertyType.CHALET,
    town: 'Serranillos del Valle',
    province: 'Madrid',
    address: 'Camino de Griñón, 15',
    latitude: 40.2062,
    longitude: -3.8795,
    contact: '900 690 900',
    imageUrls: [
      'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600607687644-c7171b42498f?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=80',
    ],
    cadastralRef: '5183920VK3751N0001XC',
    yearBuilt: 1998,
    bankDiscount: 15.0,
    auctionEndDate: null,
    isActive: true,
  },
  {
    externalId: 'HAYA-7192301',
    source: Source.HAYA,
    sourceUrl: 'https://www.haya.es/',
    title: 'Chalet adosado a estrenar en Ugena',
    description:
      'Excelente oportunidad bancaria. Adosado procedente de promoción que quedó sin habitar. Muy buenas calidades constructivas: suelos de gres rústico en planta baja y tarima flotante en dormitorios, carpintería exterior Climalit lacada en blanco y preinstalación de aire acondicionado por conductos.',
    price: 155000,
    rooms: 3,
    bathrooms: 2,
    size: 135,
    plotSize: 140,
    propertyType: PropertyType.ADOSADO,
    town: 'Ugena',
    province: 'Toledo',
    address: 'Calle Illescas, 19',
    latitude: 40.1565,
    longitude: -3.867,
    contact: '917 877 877 / inmuebles@haya.es',
    imageUrls: [
      'https://images.unsplash.com/photo-1512915922686-57c11dde9b6b?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600585152220-90363fe7e115?auto=format&fit=crop&w=1200&q=80',
    ],
    cadastralRef: '4820194VK3648N0001AZ',
    yearBuilt: 2010,
    bankDiscount: 22.0,
    auctionEndDate: null,
    isActive: true,
  },
  {
    externalId: 'SERVI-883012',
    source: Source.SERVIHABITAT,
    sourceUrl: 'https://www.servihabitat.com/es',
    title: 'Chalet en planta baja con porche y jardín',
    description:
      'Cómoda vivienda unifamiliar distribuida en una sola planta sobre parcela de 420m² en Carranque. Consta de salón comedor con estufa de pellets, cocina office amueblada, 3 dormitorios y 2 cuartos de baño completos. Zona exterior con barbacoa, trastero y espacio para aparcar vehículos.',
    price: 188000,
    rooms: 3,
    bathrooms: 2,
    size: 125,
    plotSize: 420,
    propertyType: PropertyType.CASA,
    town: 'Carranque',
    province: 'Toledo',
    address: 'Calle de la Fuente, 8',
    latitude: 40.173,
    longitude: -3.9015,
    contact: '902 153 153',
    imageUrls: [
      'https://images.unsplash.com/photo-1572120360610-d971b9d7767c?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600566752229-250ed79470f8?auto=format&fit=crop&w=1200&q=80',
    ],
    cadastralRef: '8194012VK3681S0001ZX',
    yearBuilt: 2001,
    bankDiscount: 10.0,
    auctionEndDate: null,
    isActive: true,
  },
  {
    externalId: 'ALTAM-619284',
    source: Source.ALTAMIRA,
    sourceUrl: 'https://www.altamirainmuebles.com/',
    title: 'Chalet independiente premium en El Bosque / Arroyomolinos',
    description:
      'Magnífica casa unifamiliar en parcela de 500 m². Amplio salón con techos de doble altura, cocina de diseño con península, 5 habitaciones, 4 baños (uno con bañera de hidromasaje). Semisótano acondicionado como sala de juegos y bodega. Piscina privada con iluminación LED nocturna y césped natural consolidado.',
    price: 359000,
    rooms: 5,
    bathrooms: 4,
    size: 295,
    plotSize: 500,
    propertyType: PropertyType.CHALET,
    town: 'Arroyomolinos',
    province: 'Madrid',
    address: 'Calle del Olivar, 3',
    latitude: 40.265,
    longitude: -3.9265,
    contact: '918 200 200',
    imageUrls: [
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
    ],
    cadastralRef: '3920194VK3739N0001PL',
    yearBuilt: 2011,
    bankDiscount: 5.0,
    auctionEndDate: null,
    isActive: true,
  },
  {
    externalId: 'ALISE-849102',
    source: Source.ALISEDA,
    sourceUrl: 'https://www.alisedainmobiliaria.com/',
    title: 'Pareado reformado con patio inglés',
    description:
      'Chalet pareado totalmente actualizado en Moraleja de Enmedio. Muy luminoso, con orientación sur. Salón de 30 m² con salida al porche trasero, cocina moderna con electrodomésticos integrables. 4 dormitorios dobles, garaje con puerta automática y trastero. Situado en zona residencial consolidada próxima a parada de autobús.',
    price: 275000,
    rooms: 4,
    bathrooms: 3,
    size: 210,
    plotSize: 260,
    propertyType: PropertyType.PAREADO,
    town: 'Moraleja de Enmedio',
    province: 'Madrid',
    address: 'Calle Mirasierra, 12',
    latitude: 40.2625,
    longitude: -3.864,
    contact: 'contacto@aliseda.es',
    imageUrls: [
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600573472591-ee6b68d14c68?auto=format&fit=crop&w=1200&q=80',
    ],
    cadastralRef: '2849103VK3728S0001BN',
    yearBuilt: 2003,
    bankDiscount: null,
    auctionEndDate: null,
    isActive: true,
  },
  {
    externalId: 'BOE-SUB-2024-44120',
    source: Source.BOE_SUBASTAS,
    sourceUrl: 'https://subastas.boe.es/subastas_ava.php?campo%5B0%5D=SUBASTA.ESTADO&dato%5B0%5D=EJ&campo%5B1%5D=BIEN.TIPO&dato%5B1%5D=I&campo%5B2%5D=BIEN.PROVINCIA&dato%5B2%5D=28',
    title: 'Subasta de chalet con terreno en El Álamo',
    description:
      'Subasta judicial tributaria correspondiente a vivienda unifamiliar tipo chalet aislado sobre parcela de 600m² en El Álamo. La edificación consta de planta semisótano y planta alta. 4 habitaciones, 2 baños y garaje. Posibilidad de adjudicación por debajo del valor de tasación catastral.',
    price: 175000,
    rooms: 4,
    bathrooms: 2,
    size: 190,
    plotSize: 600,
    propertyType: PropertyType.CHALET,
    town: 'El Álamo',
    province: 'Madrid',
    address: 'Calle de las Huertas, 25',
    latitude: 40.2315,
    longitude: -3.992,
    contact: null,
    imageUrls: [
      'https://images.unsplash.com/photo-1598228723793-52759bba239c?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80',
    ],
    cadastralRef: '7401928VK3874N0001LK',
    yearBuilt: 1995,
    bankDiscount: 35.0,
    auctionEndDate: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000), // In 18 days
    isActive: true,
  },
  {
    externalId: 'SOLVIA-749103',
    source: Source.SOLVIA,
    sourceUrl: 'https://www.solvia.es/es',
    title: 'Chalet independiente de estilo rústico en Griñón',
    description:
      'Precioso chalet independiente construido con muro de ladrillo toledano y vigas vistas de madera. Parcela ajardinada de 550 m² con piscina privada y cenador con horno de leña. Consta de 4 dormitorios, salón comedor de 40m² con chimenea de piedra y cocina amueblada en roble.',
    price: 320000,
    rooms: 4,
    bathrooms: 3,
    size: 250,
    plotSize: 550,
    propertyType: PropertyType.CHALET,
    town: 'Griñón',
    province: 'Madrid',
    address: 'Calle Carabaña, 4',
    latitude: 40.211,
    longitude: -3.8505,
    contact: '900 690 900',
    imageUrls: [
      'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80',
    ],
    cadastralRef: '9382019VK3793S0001PO',
    yearBuilt: 2000,
    bankDiscount: 7.5,
    auctionEndDate: null,
    isActive: true,
  },
  {
    externalId: 'HAYA-5819024',
    source: Source.HAYA,
    sourceUrl: 'https://www.haya.es/',
    title: 'Chalet rústico con vistas a la campiña en Batres',
    description:
      'Vivienda tipo chalet en entorno natural protegido, junto al Castillo de Batres. Parcela de 700 m² con arbolado y piscina. Casa de dos plantas con 3 habitaciones, 2 baños completos, salón con estufa nórdica y gran porche con vistas panorámicas al valle del Guadarrama.',
    price: 210000,
    rooms: 3,
    bathrooms: 2,
    size: 160,
    plotSize: 700,
    propertyType: PropertyType.CHALET,
    town: 'Batres',
    province: 'Madrid',
    address: 'Calle de la Fuente del Chorrillo, 6',
    latitude: 40.2135,
    longitude: -3.921,
    contact: null,
    imageUrls: [
      'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
    ],
    cadastralRef: '6192840VK3761N0001UY',
    yearBuilt: 1992,
    bankDiscount: 14.0,
    auctionEndDate: null,
    isActive: true,
  },
  {
    externalId: 'SERVI-704918',
    source: Source.SERVIHABITAT,
    sourceUrl: 'https://www.servihabitat.com/es',
    title: 'Chalet adosado económico con patio',
    description:
      'Vivienda adosada en Casarrubios del Monte en urbanización con amplias avenidas y zonas infantiles. Superficie de 115m² construidos distribuidos en dos plantas con salón luminoso, cocina independiente, 3 habitaciones y 2 baños. Patio trasero de 45m² solado. Ocasión de inversión o primera vivienda.',
    price: 152000,
    rooms: 3,
    bathrooms: 2,
    size: 115,
    plotSize: 125,
    propertyType: PropertyType.ADOSADO,
    town: 'Casarrubios del Monte',
    province: 'Toledo',
    address: 'Calle Río Tajo, 11',
    latitude: 40.1885,
    longitude: -4.0375,
    contact: '902 153 153',
    imageUrls: [
      'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1588880331179-bc9b93a8cb5e?auto=format&fit=crop&w=1200&q=80',
    ],
    cadastralRef: '1928401VK3619S0001MN',
    yearBuilt: 2007,
    bankDiscount: 20.0,
    auctionEndDate: null,
    isActive: true,
  },
  {
    externalId: 'ALTAM-910245',
    source: Source.ALTAMIRA,
    sourceUrl: 'https://www.altamirainmuebles.com/',
    title: 'Chalet pareado de diseño contemporáneo',
    description:
      'Pareado moderno de reciente construcción en Cubas de la Sagra. Excelentes acabados, climatización por aerotermia con suelo radiante y refrescante, calificación energética A. Parcela de 350 m² con porche apergolado y piscina privada. 4 dormitorios (uno en planta baja), 3 baños y garaje americano.',
    price: 330000,
    rooms: 4,
    bathrooms: 3,
    size: 230,
    plotSize: 350,
    propertyType: PropertyType.PAREADO,
    town: 'Cubas de la Sagra',
    province: 'Madrid',
    address: 'Calle Madrid, 33',
    latitude: 40.1915,
    longitude: -3.8385,
    contact: 'comercial@altamirainmuebles.com',
    imageUrls: [
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
    ],
    cadastralRef: '5920194VK3759S0001BV',
    yearBuilt: 2020,
    bankDiscount: null,
    auctionEndDate: null,
    isActive: true,
  },
  {
    externalId: 'ALISE-993812',
    source: Source.ALISEDA,
    sourceUrl: 'https://www.alisedainmobiliaria.com/',
    title: 'Finca / Chalet con parcela de 800 m² en Señorío de Illescas',
    description:
      'Chalet independiente de estilo castellano en la exclusiva urbanización El Señorío de Illescas. Campo de golf cercano, fácil acceso a la autovía A-42. Gran parcela de 800m² con vegetación consolidada, barbacoa de obra y cenador. Salón independiente de 45m², 5 dormitorios y 3 cuartos de baño.',
    price: 315000,
    rooms: 5,
    bathrooms: 3,
    size: 275,
    plotSize: 800,
    propertyType: PropertyType.FINCA,
    town: 'Illescas',
    province: 'Toledo',
    address: 'Avenida de las Naciones, 54',
    latitude: 40.127,
    longitude: -3.846,
    contact: '914 800 800',
    imageUrls: [
      'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1576941089067-2de3c901e126?auto=format&fit=crop&w=1200&q=80',
    ],
    cadastralRef: '4508102VK3645N0001DF',
    yearBuilt: 2005,
    bankDiscount: 11.5,
    auctionEndDate: null,
    isActive: true,
  },
];

async function main() {
  console.log('🌱 Starting CasaFinder database seeding...');

  // 1. Seed Test User
  const testUserEmail = 'dbenito.rodriguez@gmail.com';
  const hashedPassword = await bcrypt.hash('casafinder2024', 10);

  const testUser = await prisma.user.upsert({
    where: { email: testUserEmail },
    update: {
      name: 'Daniel',
      password: hashedPassword,
    },
    create: {
      email: testUserEmail,
      name: 'Daniel',
      password: hashedPassword,
    },
  });

  console.log(`👤 User created/verified: ${testUser.name} (${testUser.email})`);

  // 2. Seed Properties with Haversine distance calculation
  const createdProperties: Record<string, string> = {};

  for (const prop of mockProperties) {
    const distanceToRef = calculateDistanceToRef(prop.latitude, prop.longitude);

    const propertyRecord = await prisma.property.upsert({
      where: {
        source_externalId: {
          source: prop.source,
          externalId: prop.externalId,
        },
      },
      update: {
        title: prop.title,
        description: prop.description,
        price: prop.price,
        rooms: prop.rooms,
        bathrooms: prop.bathrooms,
        size: prop.size,
        plotSize: prop.plotSize,
        propertyType: prop.propertyType,
        town: prop.town,
        province: prop.province,
        address: prop.address,
        latitude: prop.latitude,
        longitude: prop.longitude,
        distanceToRef,
        contact: prop.contact,
        imageUrls: prop.imageUrls,
        cadastralRef: prop.cadastralRef,
        yearBuilt: prop.yearBuilt,
        bankDiscount: prop.bankDiscount,
        auctionEndDate: prop.auctionEndDate,
        isActive: prop.isActive,
      },
      create: {
        externalId: prop.externalId,
        source: prop.source,
        sourceUrl: prop.sourceUrl,
        title: prop.title,
        description: prop.description,
        price: prop.price,
        rooms: prop.rooms,
        bathrooms: prop.bathrooms,
        size: prop.size,
        plotSize: prop.plotSize,
        propertyType: prop.propertyType,
        town: prop.town,
        province: prop.province,
        address: prop.address,
        latitude: prop.latitude,
        longitude: prop.longitude,
        distanceToRef,
        contact: prop.contact,
        imageUrls: prop.imageUrls,
        cadastralRef: prop.cadastralRef,
        yearBuilt: prop.yearBuilt,
        bankDiscount: prop.bankDiscount,
        auctionEndDate: prop.auctionEndDate,
        isActive: prop.isActive,
      },
    });

    createdProperties[prop.externalId] = propertyRecord.id;
  }

  console.log(`🏠 Upserted ${Object.keys(createdProperties).length} properties with Haversine distances to Arroyomolinos.`);

  // 3. Seed Price Changes (Idempotent cleanup & insertion)
  const priceChangesData = [
    {
      externalId: 'SOLVIA-892147',
      oldPrice: 195000,
      newPrice: 179000,
      changedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), // 14 days ago
    },
    {
      externalId: 'ALTAM-501982',
      oldPrice: 265000,
      newPrice: 249000,
      changedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
    },
    {
      externalId: 'ALTAM-501982',
      oldPrice: 249000,
      newPrice: 239000,
      changedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
    },
    {
      externalId: 'SOLVIA-920184',
      oldPrice: 315000,
      newPrice: 295000,
      changedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
    },
  ];

  for (const pc of priceChangesData) {
    const propertyId = createdProperties[pc.externalId];
    if (propertyId) {
      // Check if price change already exists
      const existing = await prisma.priceChange.findFirst({
        where: {
          propertyId,
          oldPrice: pc.oldPrice,
          newPrice: pc.newPrice,
        },
      });

      if (!existing) {
        await prisma.priceChange.create({
          data: {
            propertyId,
            oldPrice: pc.oldPrice,
            newPrice: pc.newPrice,
            changedAt: pc.changedAt,
          },
        });
      }
    }
  }

  console.log(`📉 Seeded historical price changes.`);

  // 4. Seed Favorites at different levels
  const favoritesData = [
    {
      externalId: 'BOE-SUB-2024-28194',
      level: FavoriteLevel.ME_ENCANTA,
      notes:
        'Chalet en Serranillos con parcela de 520m² y piscina. Subasta judicial con precio muy atractivo. Verificar estado posesorio antes de pujar.',
    },
    {
      externalId: 'SERVI-992014',
      level: FavoriteLevel.PARA_VER,
      notes:
        'Zona Las Castañeras en Arroyomolinos. Contactar con Servihabitat para visita el próximo fin de semana.',
    },
    {
      externalId: 'SOLVIA-892147',
      level: FavoriteLevel.ME_GUSTA,
      notes:
        'Muy buen precio (179.000€) y patio de esquina de 95m² en Ugena. A sólo 13 km de Arroyomolinos.',
    },
    {
      externalId: 'ALISE-774023',
      level: FavoriteLevel.ME_GUSTA,
      notes:
        'Adosado céntrico en Griñón con buhardilla habilitada y garaje. Excelente ubicación urbana.',
    },
  ];

  for (const fav of favoritesData) {
    const propertyId = createdProperties[fav.externalId];
    if (propertyId) {
      await prisma.favorite.upsert({
        where: {
          propertyId_userId: {
            propertyId,
            userId: testUser.id,
          },
        },
        update: {
          level: fav.level,
          notes: fav.notes,
        },
        create: {
          propertyId,
          userId: testUser.id,
          level: fav.level,
          notes: fav.notes,
        },
      });
    }
  }

  console.log(`⭐ Seeded user favorites with notes and different interest levels.`);

  // 5. Seed SearchRuns (to have realistic monitoring activity)
  const searchRuns = [
    {
      source: Source.BOE_SUBASTAS,
      startedAt: new Date(Date.now() - 3 * 60 * 60 * 1000), // 3 hours ago
      completedAt: new Date(Date.now() - 2 * 60 * 60 * 1000 - 50 * 60 * 1000),
      propertiesFound: 18,
      propertiesNew: 3,
      priceChanges: 1,
      errors: null,
      status: SearchRunStatus.COMPLETED,
    },
    {
      source: Source.SOLVIA,
      startedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
      completedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000 + 4 * 60 * 1000),
      propertiesFound: 24,
      propertiesNew: 6,
      priceChanges: 2,
      errors: null,
      status: SearchRunStatus.COMPLETED,
    },
    {
      source: Source.HAYA,
      startedAt: new Date(Date.now() - 15 * 60 * 1000), // 15 mins ago
      completedAt: null,
      propertiesFound: 8,
      propertiesNew: 1,
      priceChanges: 0,
      errors: null,
      status: SearchRunStatus.RUNNING,
    },
  ];

  for (const run of searchRuns) {
    const existingRun = await prisma.searchRun.findFirst({
      where: {
        source: run.source,
        status: run.status,
      },
    });

    if (!existingRun) {
      await prisma.searchRun.create({
        data: run,
      });
    }
  }

  console.log(`🔍 Seeded scraper SearchRuns.`);
  console.log('✅ CasaFinder database seeding completed successfully.');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

