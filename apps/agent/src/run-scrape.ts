import dotenv from 'dotenv';
dotenv.config();

import { PrismaClient } from '@prisma/client';
import {
  SEARCH_CONFIG,
  REFERENCE_POINT,
  RawProperty,
  Source,
} from '@casafinder/shared';
import { BoeScraper } from './scrapers/boe.scraper';
import { SolviaScraper } from './scrapers/solvia.scraper';
import { HayaScraper } from './scrapers/haya.scraper';
import { ServihabitatScraper } from './scrapers/servihabitat.scraper';
import { AltamiraScraper } from './scrapers/altamira.scraper';
import { AlisedaScraper } from './scrapers/aliseda.scraper';
import { DedupService } from './services/dedup.service';
import { GeoService } from './services/geo.service';

const prisma = new PrismaClient();
const dedupService = new DedupService();
const geoService = new GeoService();

async function main() {
  console.log('=====================================================');
  console.log('🤖 CASAFINDER - AGENTE DE BÚSQUEDA PROGRAMADA');
  console.log(`Fecha: ${new Date().toISOString()}`);
  console.log(`Criterios: Max ${SEARCH_CONFIG.maxPrice} € | Radio ${SEARCH_CONFIG.radiusKm} km desde ${REFERENCE_POINT.name}`);
  console.log('=====================================================\n');

  const scrapers = [
    new BoeScraper(),
    new SolviaScraper(),
    new HayaScraper(),
    new ServihabitatScraper(),
    new AltamiraScraper(),
    new AlisedaScraper(),
  ];

  const searchParams = {
    maxPrice: SEARCH_CONFIG.maxPrice,
    centerLat: REFERENCE_POINT.lat,
    centerLon: REFERENCE_POINT.lon,
    radiusKm: SEARCH_CONFIG.radiusKm,
    propertyTypes: [...SEARCH_CONFIG.propertyTypes],
  };

  const allRawProperties: RawProperty[] = [];

  for (const scraper of scrapers) {
    console.log(`\n▶ Ejecutando scraper: ${scraper.name}...`);
    const startTime = new Date();
    let foundCount = 0;
    let errorMsg: string | null = null;

    try {
      const items = await scraper.search(searchParams);
      foundCount = items.length;
      allRawProperties.push(...items);
      console.log(`✓ ${scraper.name}: ${foundCount} resultados brutos obtenidos.`);
    } catch (err: any) {
      errorMsg = err?.message || String(err);
      console.error(`✗ Error en scraper ${scraper.name}:`, errorMsg);
    }

    // Try logging execution run if SearchRun model exists
    try {
      await (prisma as any).searchRun?.create({
        data: {
          source: scraper.source,
          startedAt: startTime,
          completedAt: new Date(),
          propertiesFound: foundCount,
          errors: errorMsg,
          status: errorMsg ? 'FAILED' : 'COMPLETED',
        },
      });
    } catch {
      // ignore if table not migrated yet
    }
  }

  console.log(`\nTotal propiedades en bruto recolectadas: ${allRawProperties.length}`);

  // Deduplication
  console.log('🔍 Deduplicando anuncios por catastro, origen y proximidad física...');
  const uniqueProperties = dedupService.deduplicate(allRawProperties);
  console.log(`✓ Propiedades únicas tras deduplicación: ${uniqueProperties.length}`);

  // Database ingestion
  let inserted = 0;
  let updated = 0;
  let priceChanges = 0;

  for (const raw of uniqueProperties) {
    try {
      // Calculate coordinates if missing using town lookup
      let lat = raw.latitude;
      let lon = raw.longitude;
      if (!lat || !lon) {
        const coords = geoService.getCoordinatesForTown(raw.town);
        if (coords) {
          lat = coords.lat;
          lon = coords.lon;
        }
      }

      // Calculate distance to Arroyomolinos
      const distanceToRef = geoService.calculateDistanceToRef(lat, lon);

      // Check existing property for price changes
      const existing = await prisma.property.findFirst({
        where: {
          source: raw.source as any,
          externalId: raw.externalId,
        },
      });

      if (existing) {
        if (existing.price !== raw.price) {
          console.log(`📉 Cambio de precio detectado en "${raw.title}": ${existing.price}€ -> ${raw.price}€`);
          // Record price change
          await prisma.priceChange.create({
            data: {
              propertyId: existing.id,
              oldPrice: existing.price,
              newPrice: raw.price,
            },
          });
          priceChanges++;
        }

        await prisma.property.update({
          where: { id: existing.id },
          data: {
            title: raw.title,
            price: raw.price,
            rooms: raw.rooms ?? existing.rooms,
            size: raw.size ?? existing.size,
            distanceToRef: distanceToRef ?? existing.distanceToRef,
            contact: raw.contact ?? existing.contact,
            lastSeenAt: new Date(),
            isActive: true,
          },
        });
        updated++;
      } else {
        await prisma.property.create({
          data: {
            externalId: raw.externalId,
            source: raw.source as any,
            sourceUrl: raw.sourceUrl,
            title: raw.title,
            description: raw.description,
            price: raw.price,
            rooms: raw.rooms,
            bathrooms: raw.bathrooms,
            size: raw.size,
            plotSize: raw.plotSize,
            propertyType: raw.propertyType as any,
            town: raw.town,
            address: raw.address,
            latitude: lat,
            longitude: lon,
            distanceToRef,
            contact: raw.contact,
            cadastralRef: raw.cadastralRef,
            bankDiscount: raw.bankDiscount,
            auctionEndDate: raw.auctionEndDate ? new Date(raw.auctionEndDate) : null,
            imageUrls: raw.imageUrls || [],
          },
        });
        inserted++;
      }
    } catch (dbErr) {
      console.warn(`Error al guardar propiedad ${raw.title}:`, dbErr);
    }
  }

  console.log('\n=====================================================');
  console.log('✅ RESUMEN DE LA EJECUCIÓN:');
  console.log(`- Nuevas propiedades insertadas: ${inserted}`);
  console.log(`- Propiedades existentes actualizadas: ${updated}`);
  console.log(`- Cambios de precio registrados: ${priceChanges}`);
  console.log('=====================================================\n');
}

main()
  .catch((e) => {
    console.error('Error fatal durante la ejecución del scraping:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
